"use client";

import Link from "next/link";
import { AudienceMap } from "./AudienceMap";
import { useId, useState } from "react";
import {
  ChartNoAxesCombined, Check, Eye, FileText, Globe, MapPin, MousePointerClick, Users,
} from "lucide-react";
import type { AnalyticsData, AnalyticsDays, Ranking } from "@/lib/queries/site-analytics";

const number = new Intl.NumberFormat("pt-BR");
const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });
const timestamp = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
});
const metrics = [
  { key: "visits", label: "Visitas", Icon: Globe, color: "color-mix(in srgb,var(--accent) 75%,black)" },
  { key: "active", label: "Usuários ativos", Icon: Users, color: "#7363dc" },
  { key: "views", label: "Visualizações", Icon: Eye, color: "#00877c" },
  { key: "clicks", label: "Cliques", Icon: MousePointerClick, color: "#d45b3d" },
] as const;
type Metric = typeof metrics[number];
type Period = AnalyticsData["current"];

function shortDate(iso: string) {
  return iso.slice(8) + "/" + iso.slice(5, 7);
}

function interval(period: Period) {
  return shortDate(period.points[0].date) + " a " + shortDate(period.points[period.points.length - 1].date);
}

function Change({ value, before }: { value: number; before: number }) {
  if (!before) return <span className="text-xs text-soft">Sem base anterior</span>;
  const change = (value - before) / before;
  const tone = change > 0 ? "text-tint-green-ink bg-tint-green" : change < 0 ? "text-tint-red-ink bg-tint-red" : "text-soft bg-sand";
  return (
    <span className={`rounded-full px-2 py-1 text-xs font-bold ${tone}`}>
      {change > 0 ? "+" : ""}{percent.format(change)}
      <span className="sr-only"> em relação ao período anterior</span>
    </span>
  );
}

// Segmentos retos preservam picos e dias sem visitas nos dois tamanhos de gráfico.
function line(values: number[], ceiling: number) {
  return values.map((value, index) => `${index ? "L" : "M"}${100 * index / (values.length - 1)},${100 - 100 * value / ceiling}`).join(" ");
}

function Trend({ data, metric }: { data: AnalyticsData; metric: Metric }) {
  const gradient = useId();
  const [cursor, setCursor] = useState<number | null>(null);
  const [compare, setCompare] = useState(true);
  const { current, previous } = data;
  const values = current.points.map((day) => day[metric.key]);
  const before = previous.points.map((day) => day[metric.key]);
  const ceiling = 4 * Math.max(1, Math.ceil(Math.max(...values, ...(compare ? before : [])) / 4));
  const peak = values.indexOf(Math.max(...values));
  const index = cursor ?? peak;
  const last = values.length - 1;
  const x = 100 * index / last;
  const y = 100 - 100 * values[index] / ceiling;
  const path = line(values, ceiling);
  const date = shortDate(current.points[index].date);
  const detail = date + " · " + number.format(values[index]);
  const other = shortDate(previous.points[index].date) + " · " + number.format(before[index]);

  return (
    <section className="flex min-w-0 flex-col rounded-[22px] bg-[#19191c] p-5 text-white @sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-extrabold">{metric.label} por dia</h3>
        <button
          type="button"
          aria-pressed={compare}
          onClick={() => setCompare(!compare)}
          className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-white/85 focus-visible:outline-white"
        >
          <span className={`flex size-4 items-center justify-center rounded border ${compare ? "border-white bg-white text-ink" : "border-white/70"}`}>
            {compare && <Check size={13} strokeWidth={3} aria-hidden="true" />}
          </span>
          Comparar períodos
        </button>
      </div>
      <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-xs text-white/80">
        <span className="flex items-center gap-2"><span className="h-0.5 w-5 bg-[var(--map-color)]" />{interval(current)}</span>
        {compare && <span className="flex items-center gap-2"><span className="w-5 border-t-2 border-dashed border-white/60" />{interval(previous)}</span>}
      </div>
      <div className="relative mt-6 mb-4 flex min-h-40 flex-1 gap-3 text-[11px] font-semibold tabular-nums text-white/70">
        <div className="-my-2 flex flex-col items-end justify-between">
          {[4, 3, 2, 1, 0].map((n) => <span key={n}>{number.format(n * ceiling / 4)}</span>)}
        </div>
        <div
          className="relative min-w-0 flex-1 rounded-sm focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-white"
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            setCursor(Math.max(0, Math.min(last, Math.round((e.clientX - box.left) * last / box.width))));
          }}
          onPointerLeave={(e) => { if (e.pointerType === "mouse") setCursor(null); }}
        >
          <svg className="absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="var(--map-color)" stopOpacity=".38" />
                <stop offset="1" stopColor="var(--map-color)" stopOpacity=".015" />
              </linearGradient>
            </defs>
            {[0, 25, 50, 75, 100].map((v) => (
              <path key={v} d={`M0,${v}H100`} stroke="#ffffff22" vectorEffect="non-scaling-stroke" />
            ))}
            {compare && <path d={line(before, ceiling)} stroke="#aaaab1" strokeDasharray="5 5" strokeWidth="1.6" vectorEffect="non-scaling-stroke" fill="none" />}
            <path d={path + " L100,100 H0 Z"} fill={`url(#${gradient})`} />
            <path d={path} stroke="var(--map-color)" strokeLinejoin="round" strokeWidth="2.75" vectorEffect="non-scaling-stroke" fill="none" />
          </svg>
          <div style={{ left: x + "%" }} className="absolute inset-y-0 border-l border-dashed border-white/45">
            <span className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[var(--map-color)] ring-4 ring-accent/20" style={{ top: y + "%" }} />
          </div>
          <input
            aria-label={`Explorar ${metric.label.toLowerCase()} por dia`}
            aria-valuetext={detail + (compare ? ", período anterior " + other : "")}
            type="range" min={0} max={last} value={index}
            onChange={(e) => setCursor(e.currentTarget.valueAsNumber)}
            onBlur={() => setCursor(null)}
            className="absolute inset-0 size-full cursor-crosshair opacity-0"
          />
        </div>
      </div>
      <div className="ml-7 flex justify-between text-[11px] text-white/75">
        {[0, 1, 2, 3, 4].map((n) => <span key={n}>{shortDate(current.points[Math.round(n * last / 4)].date)}</span>)}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-1 border-t border-white/15 pt-3 text-xs font-semibold tabular-nums">
        <span className="text-[var(--map-color)]">{cursor === null && values[index] > 0 ? "Pico em " : ""}{detail}</span>
        {compare && <span className="text-white/75">Anterior em {other}</span>}
      </div>
    </section>
  );
}

const palette = ["var(--accent)", "#7964df", "#119988", "#e86846", "#3a80c7", "#a04981", "#637336", "#ac5b2b", "#395057", "#8c8592", "#bc3854"];

function Clicks({ rows, total }: { rows: Ranking; total: number }) {
  const [selected, setSelected] = useState<number | null>(null);
  const focus = selected === null ? null : rows[selected];
  const stops = rows.map((row, i) => {
    const start = rows.slice(0, i).reduce((sum, entry) => entry.count + sum, 0);
    return { ...row, start: 100 * start / total, share: 100 * row.count / total };
  });
  return (
    <section className="min-w-0 rounded-[22px] border border-line p-5">
      <h3 className="font-extrabold">Cliques por ação</h3>
      {!total ? <p className="mt-3 text-sm text-soft">Nenhum clique registrado.</p> : (
        <>
          <div className="relative mx-auto my-4 grid size-36 place-items-center">
            <svg viewBox="0 0 120 120" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
              {stops.map(({ label, start, share }, i) => {
                const length = rows.length === 1 ? share : share - Math.min(0.65, share / 4);
                return (
                  <circle key={label} cx="60" cy="60" r="50" pathLength="100" fill="none" stroke={palette[i]}
                    strokeWidth={selected === i ? 16 : 12} strokeDasharray={`${length} ${100 - length}`} strokeDashoffset={-start}
                    opacity={!focus || selected === i ? 1 : 0.28} className="motion-safe:transition-all" />
                );
              })}
            </svg>
            <div className="flex flex-col items-center text-center">
              <b className="text-xl font-black">{focus ? percent.format(focus.count / total) : number.format(total)}</b>
              <span className="max-w-24 text-[11px] font-semibold text-soft">{focus?.label ?? "cliques"}</span>
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto">
            {rows.map(({ label, count }, i) => (
              <button key={label} type="button" aria-pressed={selected === i}
                aria-label={`${label}, ${count} cliques, ${percent.format(count / total)}`}
                onClick={() => setSelected(selected === i ? null : i)}
                className="flex min-h-9 w-full items-center gap-2 rounded-lg px-1.5 text-left text-[13px] hover:bg-sand focus-visible:-outline-offset-2 aria-pressed:bg-sand">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: palette[i] }} />
                <span className="flex-1 font-medium">{label}</span>
                <b className="tabular-nums">{number.format(count)}</b>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function RankingList({ rows, pages = false }: { rows: Ranking; pages?: boolean }) {
  const Icon = pages ? FileText : MapPin;
  return (
    <section className="min-w-0 rounded-[22px] border border-line p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-extrabold"><Icon size={17} aria-hidden="true" />{pages ? "Páginas mais vistas" : "Principais cidades"}</h3>
        <span className="text-xs font-semibold text-soft">{pages ? "Visualizações" : "Visitas"}</span>
      </div>
      {!rows.length && <p className="text-sm text-soft">Sem dados neste período.</p>}
      <ol className="flex flex-col gap-2">
        {rows.map(({ label, count }, i) => (
          <li key={label} className="relative isolate flex min-h-9 items-center gap-3 px-2 text-[13px]">
            <span className={`absolute inset-y-0 left-0 -z-10 rounded-lg ${pages ? "bg-[#f0edff]" : "bg-accent/20"}`}
              style={{ width: 100 * count / rows[0].count + "%" }} />
            <span className="text-xs font-bold text-soft">{i + 1}</span>
            <span className="flex-1 font-semibold [overflow-wrap:anywhere]">{label}</span>
            <b className="tabular-nums">{number.format(count)}</b>
          </li>
        ))}
      </ol>
    </section>
  );
}

type DashboardProps = { data: AnalyticsData; days: AnalyticsDays; includeToday: boolean };

export function AudienceDashboard({ data, days, includeToday }: DashboardProps) {
  const [metric, setMetric] = useState<Metric>(metrics[0]);
  const { current, previous } = data;
  const href = (period: AnalyticsDays, today: boolean) => `/backstage?dias=${period}${today ? "&hoje=1" : ""}`;
  const empty = metrics.every(({ key }) => !current[key]) && !current.events;
  return (
    <section className="@container [--map-color:color-mix(in_srgb,var(--accent)_65%,white)] rounded-3xl border border-line bg-card p-4 text-ink sm:p-6" aria-label="Audiência do site">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ChartNoAxesCombined className="size-11 shrink-0 rounded-2xl bg-ink p-2.5 text-[var(--map-color)]" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-extrabold tracking-tight @md:text-xl">Audiência do site</h2>
            <p className="text-xs font-medium text-soft">Google Analytics · {interval(current)}</p>
          </div>
        </div>
        <nav aria-label="Período das visitas" className="flex flex-wrap items-center gap-3">
          <div className="grid grid-cols-4 rounded-2xl bg-sand p-1">
            {([7, 28, 30, 90] as const).map((period) => (
              <Link key={period} href={href(period, includeToday)} aria-current={period === days ? "true" : undefined}
                prefetch={false} scroll={false} aria-label={`Últimos ${period} dias`}
                className="inline-flex min-h-10 items-center justify-center rounded-xl px-1 text-xs font-bold hover:underline aria-current:bg-ink aria-current:text-white @md:px-3">
                {period} dias
              </Link>
            ))}
          </div>
          <Link href={href(days, !includeToday)} prefetch={false} scroll={false}
            aria-label={includeToday ? "Hoje incluído. Excluir hoje" : "Incluir hoje"}
            className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold hover:underline">
            <span className={`grid size-4 place-items-center rounded border border-soft ${includeToday ? "bg-ink text-white" : ""}`}>
              {includeToday && <Check size={13} aria-hidden="true" />}
            </span>
            Incluir hoje
          </Link>
        </nav>
      </div>
      {empty ? <p className="mt-6 text-soft">Sem atividade registrada pelo Google Analytics neste período.</p> : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 @min-[660px]:grid-cols-4" role="group" aria-label="Indicador do gráfico diário">
            {metrics.map((item) => {
              const { key, Icon, label, color } = item;
              const points = current.points.map((day) => day[key]);
              const active = metric.key === key;
              return (
                <button key={key} type="button" aria-pressed={active} onClick={() => setMetric(item)}
                  className="min-w-0 rounded-[18px] border border-line p-3 text-left hover:border-ink motion-safe:transition-colors aria-pressed:border-ink aria-pressed:bg-accent/10 aria-pressed:ring-1 aria-pressed:ring-ink @md:p-4">
                  <span className="flex flex-wrap items-center gap-2 text-xs font-bold text-soft [overflow-wrap:anywhere] @lg:text-[13px]">
                    <Icon size={17} aria-hidden="true" className="hidden @sm:block" />{label}
                  </span>
                  <strong className="my-1 block text-2xl font-extrabold tracking-tight [overflow-wrap:anywhere] @md:text-3xl">{number.format(current[key])}</strong>
                  <span className="flex flex-wrap items-center justify-between gap-1">
                    <Change value={current[key]} before={previous[key]} />
                    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="hidden h-6 w-1/3 overflow-visible @sm:block">
                      <path d={line(points, Math.max(...points, 1))} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                    </svg>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="my-3 flex flex-wrap justify-between gap-2 text-xs text-soft">
            <span>Variação em relação a {interval(previous)}</span>
            <span>Selecione um indicador para explorar o gráfico.</span>
          </div>
          <div className="grid gap-4 @min-[820px]:grid-cols-[minmax(0,2fr)_minmax(270px,1fr)]">
            <Trend data={data} metric={metric} />
            <Clicks rows={data.byClick} total={current.clicks} />
          </div>
          {current.visits > 0 && <AudienceMap geo={data.geo} total={current.visits} />}
          <div className="mt-4 grid gap-4 @min-[660px]:grid-cols-2">
            <RankingList rows={data.cities} />
            <RankingList rows={data.pages} pages />
          </div>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-soft">
            <span>Usuários totais <b className="text-ink">{number.format(current.users)}</b></span>
            <span>Novos usuários <b className="text-ink">{number.format(current.newUsers)}</b></span>
            <span>Eventos <b className="text-ink">{number.format(current.events)}</b></span>
          </div>
        </>
      )}
      <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-soft">
        Consulta em {timestamp.format(data.fetchedAt)} (Brasília). Cada visita corresponde a uma sessão.
        {includeToday && " Os dados de hoje são parciais."}
      </p>
    </section>
  );
}
