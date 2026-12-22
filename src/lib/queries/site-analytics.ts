import "server-only";
import { JWT } from "google-auth-library";
import { z } from "zod";
import { isEditor, type RoleHolder } from "@/lib/access";
import { isAnalyticsPage } from "@/lib/analytics";
import { isPanelVerified } from "@/lib/panel-gate";
import { toSaoPauloInput } from "@/lib/datetime";

export type AnalyticsDays = 7 | 28 | 30 | 90;
export type Ranking = { label: string; count: number }[];

// Só eventos emitidos pelo site. O "click" automático do GA4 pode contar o mesmo link de novo.
const clicks = new Map([
  ["whatsapp_click", "WhatsApp"],
  ["map_click", "Mapa"],
  ["registration_click", "Abrir inscrição"],
  ["social_click", "Redes sociais"],
  ["calendar_click", "Adicionar à agenda"],
  ["phone_click", "Telefone"],
  ["email_click", "E-mail"],
  ["navigation_click", "Navegação interna"],
  ["portfolio_click", "Portfólio"],
  ["outbound_click", "Outros sites"],
  ["button_click", "Botões"],
]);

const credentials = z.object({
  client_email: z.email(),
  private_key: z.string().min(1),
});

const metric = z.object({ value: z.string().regex(/^\d+$/).transform(Number) });
const dimension = z.object({ value: z.string() });
const traffic = z.tuple([metric, metric, metric]);
const totalRow = z.object({
  dimensionValues: z.tuple([z.object({ value: z.enum(["current", "previous"]) })]),
  metricValues: z.tuple([metric, metric, metric, metric, metric, metric]),
});
const rankRow = z.object({ dimensionValues: z.tuple([dimension]), metricValues: z.tuple([metric]) });
const eventRow = rankRow.extend({ dimensionValues: z.tuple([dimension, dimension]) });
const dailyRow = rankRow.extend({ metricValues: traffic });
const report = <T extends z.ZodType>(row: T) => z.object({ rows: z.array(row).default([]) });
const batch = z.object({
  reports: z.tuple([report(totalRow), report(rankRow), report(eventRow), report(rankRow), report(dailyRow)]),
});

const countryNames = new Intl.DisplayNames("pt-BR", { type: "region", fallback: "none" });
const states: Record<string, string> = {
  AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará",
  DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso",
  MS: "Mato Grosso do Sul", MG: "Minas Gerais", PA: "Pará", PB: "Paraíba", PR: "Paraná",
  PE: "Pernambuco", PI: "Piauí", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte",
  RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina", SP: "São Paulo",
  SE: "Sergipe", TO: "Tocantins",
};

function regionKey(name: string) {
  return name.toLowerCase().replace(/^state of /, "").normalize("NFD").replace(/\p{M}/gu, "");
}

const stateCodes = new Map(Object.entries(states).map(([code, label]) => [regionKey(label), code]));
stateCodes.set("federal district", "DF");

function locations(rows: z.infer<typeof rankRow>[], brazil: boolean) {
  let unknown = 0;
  const counts = new Map<string, { code: string; label: string; count: number }>();
  for (const { dimensionValues: [{ value }], metricValues: [{ value: count }] } of rows) {
    if (!count) continue;
    const code = brazil ? stateCodes.get(regionKey(value)) : value;
    const label = code && /^[A-Z]{2}$/.test(code) && code !== "ZZ"
      ? (brazil ? states[code] : countryNames.of(code)) : undefined;
    if (!code || !label) {
      unknown += count;
      continue;
    }
    counts.set(code, { code, label, count: (counts.get(code)?.count ?? 0) + count });
  }
  const places = [...counts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "pt-BR"));
  return { places, unknown };
}

function parseGeography(input: unknown) {
  const schema = z.object({ reports: z.tuple([report(rankRow), report(rankRow)]) });
  const [countries, regions] = schema.parse(input).reports;
  return { world: locations(countries.rows, false), br: locations(regions.rows, true) };
}

function rankedReport(dimension: string, name: string) {
  return {
    dimensions: [{ name: dimension }],
    metrics: [{ name }],
    orderBys: [{ metric: { metricName: name }, desc: true }],
    limit: "10",
  };
}

function readRanking(rows: z.infer<typeof rankRow>[], labelFor: (value: string) => string | undefined): Ranking {
  return rows.flatMap(({ dimensionValues, metricValues }) => {
    const label = labelFor(dimensionValues[0].value);
    const count = metricValues[0].value;
    return label && count > 0 ? [{ label, count }] : [];
  }).slice(0, 5);
}

// Aritmética de datas de calendário, sem depender do fuso do servidor.
function offset(date: string, days: number) {
  const value = new Date(date + "T00:00:00Z");
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function parseReport(input: unknown, firstDay: string, days: AnalyticsDays) {
  const [summary, cities, events, pages, daily] = batch.parse(input).reports;
  const actionCounts = new Map<string, number>();
  // A API omite dias sem atividade e não garante a ordem das linhas.
  const series = Array.from({ length: 2 * days }, (_, i) => ({
    date: offset(firstDay, i), visits: 0, active: 0, views: 0, clicks: 0,
  }));
  const byDate = new Map(series.map((day) => [day.date.replaceAll("-", ""), day]));
  for (const { dimensionValues: [date], metricValues: [visits, active, views] } of daily.rows) {
    const day = byDate.get(date.value);
    if (day) Object.assign(day, { visits: visits.value, active: active.value, views: views.value });
  }
  for (const { dimensionValues: [event, date], metricValues: [count] } of events.rows) {
    const day = byDate.get(date.value);
    const label = clicks.get(event.value);
    if (!day || !label || !count.value) continue;
    day.clicks += count.value;
    if (day.date >= series[days].date) actionCounts.set(label, (actionCounts.get(label) ?? 0) + count.value);
  }
  function period(name: "current" | "previous") {
    const values = summary.rows.find((row) => row.dimensionValues[0].value === name)?.metricValues;
    const points = name === "current" ? series.slice(days) : series.slice(0, days);
    // Usuários do período vêm do GA4. Somar usuários diários duplicaria quem voltou.
    return {
      visits: values?.[0].value ?? 0, active: values?.[1].value ?? 0, views: values?.[2].value ?? 0,
      users: values?.[3].value ?? 0, newUsers: values?.[4].value ?? 0, events: values?.[5].value ?? 0,
      clicks: points.reduce((sum, point) => sum + point.clicks, 0),
      points,
    };
  }
  return {
    current: period("current"),
    previous: period("previous"),
    byClick: Array.from(actionCounts, ([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
    cities: readRanking(cities.rows, (city) => city.startsWith("(") ? undefined : city),
    pages: readRanking(pages.rows, (path) => {
      if (!isAnalyticsPage(path) || /[?#]/.test(path)) return;
      return path === "/" ? "Início" : path;
    }),
    fetchedAt: new Date(),
  };
}

export type AnalyticsData = Awaited<ReturnType<typeof fetchReport>>;

async function fetchReport(property: string, account: z.infer<typeof credentials>, days: AnalyticsDays, endDate: string) {
  const client = new JWT({
    email: account.client_email,
    key: account.private_key,
    scopes: ["https://www.googleapis.com/auth/analytics.readonly"],
    transporterOptions: { timeout: 6000, retry: false },
  });
  const current = { startDate: offset(endDate, 1 - days), endDate };
  const previous = { startDate: offset(endDate, 1 - 2 * days), endDate: offset(endDate, -days) };
  const both = [{ startDate: previous.startDate, endDate }];
  const metrics = ["sessions", "activeUsers", "screenPageViews"].map((name) => ({ name }));
  const requests = [
    {
      dateRanges: [{ ...current, name: "current" }, { ...previous, name: "previous" }],
      metrics: [...metrics, { name: "totalUsers" }, { name: "newUsers" }, { name: "eventCount" }],
    },
    { ...rankedReport("city", "sessions"), dateRanges: [current] },
    {
      dateRanges: both,
      dimensions: [{ name: "eventName" }, { name: "date" }],
      metrics: [{ name: "eventCount" }],
      dimensionFilter: { filter: { fieldName: "eventName", inListFilter: { values: [...clicks.keys()], caseSensitive: true } } },
    },
    { ...rankedReport("pagePath", "screenPageViews"), dateRanges: [current] },
    { dateRanges: both, dimensions: [{ name: "date" }], metrics },
  ];
  const url = `https://analyticsdata.googleapis.com/v1beta/properties/${property}:batchRunReports`;
  const response = await client.request({ url, method: "POST", data: { requests } });
  const data = parseReport(response.data, previous.startDate, days);
  // O GA4 aceita cinco relatórios por lote. Consultar países diretamente evita somar UFs.
  const geo = data.current.visits ? await client.request({
    url, method: "POST",
    data: {
      requests: [
        { ...rankedReport("countryId", "sessions"), limit: "300", dateRanges: [current] },
        {
          ...rankedReport("region", "sessions"), limit: "100", dateRanges: [current],
          dimensionFilter: { filter: { fieldName: "countryId", stringFilter: { matchType: "EXACT", value: "BR" } } },
        },
      ],
    },
  }).then((result) => parseGeography(result.data)).catch(() => null) : null;
  return { ...data, geo };
}

// Compartilha apenas os totais agregados, por até 15 minutos em cada instância.
const cache = new Map<string, {
  endDate: string;
  property: string;
  expires: number;
  report: ReturnType<typeof fetchReport>;
}>();

export async function getSiteAnalytics(actor: RoleHolder & { id: string }, days: AnalyticsDays, includeToday = false) {
  if (!isEditor(actor) || !(await isPanelVerified(actor.id))) return null;

  const property = process.env.GA4_PROPERTY_ID?.trim();
  const json = process.env.GA4_SERVICE_ACCOUNT_JSON;
  if (!property || !json) return { status: "missing" } as const;
  if (!/^\d+$/.test(property)) return { status: "invalid" } as const;

  const today = toSaoPauloInput(new Date()).slice(0, 10);
  const endDate = includeToday ? today : offset(today, -1);
  const key = `${days}:${includeToday}`;
  let entry = cache.get(key);
  if (!entry || entry.endDate !== endDate || entry.property !== property || entry.expires <= Date.now()) {
    let account;
    try {
      account = credentials.parse(JSON.parse(json));
    } catch {
      return { status: "invalid" } as const;
    }
    entry = { endDate, property, expires: Date.now() + 15 * 60_000, report: fetchReport(property, account, days, endDate) };
    cache.set(key, entry);
  }
  try {
    return { status: "ready", data: await entry.report } as const;
  } catch {
    // Erros do cliente Google podem conter os cabeçalhos da requisição.
    if (cache.get(key) === entry) cache.delete(key);
    return { status: "unavailable" } as const;
  }
}
