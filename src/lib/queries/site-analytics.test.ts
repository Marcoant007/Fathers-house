import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getSiteAnalytics } from "./site-analytics";

const { request, verified } = vi.hoisted(() => ({ request: vi.fn(), verified: vi.fn() }));
vi.mock("google-auth-library", () => ({
  JWT: class {
    request = request;
  },
}));
vi.mock("@/lib/panel-gate", () => ({ isPanelVerified: verified }));

const actor = (role: "ADMIN" | "MIDIA" | "LIDER") => ({
  id: "equipe", roles: [{ role, ministryId: null }],
});
const row = (label: string, value: number) => ({
  dimensionValues: [{ value: label }], metricValues: [{ value: String(value) }],
});
const empty = { data: { reports: [{}, {}, {}, {}, {}] } };
const metrics = (label: string, ...values: number[]) => ({
  dimensionValues: [{ value: label }], metricValues: values.map((value) => ({ value: String(value) })),
});
const event = (label: string, count: number, date = "20260614") => ({
  ...row(label, count), dimensionValues: [{ value: label }, { value: date }],
});

describe("Visitas ao site na visão geral", () => {
  beforeEach(() => {
    verified.mockResolvedValue(true);
    vi.stubEnv("GA4_PROPERTY_ID", "123456");
    vi.stubEnv("GA4_SERVICE_ACCOUNT_JSON", JSON.stringify({ client_email: "teste@example.org", private_key: "mock" }));
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-15T15:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.resetAllMocks();
  });

  it("separa sessões, usuários e visualizações e soma só cliques próprios", async () => {
    request.mockResolvedValueOnce({ data: { reports: [
      { rows: [metrics("previous", 90, 51, 152, 66, 50, 555), metrics("current", 120, 72, 341, 81, 61, 988)] },
      { rows: [row("(not set)", 75), row("Vitória", 25)] },
      { rows: [event("click", 30), event("registration_complete", 10), event("whatsapp_click", 8),
        event("map_click", 2), event("map_click", 1, "20260613"), event("map_click", 6, "20260515")] },
      { rows: [row("/", 100), row("/agenda", 54), row("/backstage", 7), row("/agenda?nome=Ana", 1)] },
      { rows: [metrics("20260614", 50, 45, 121), metrics("20260516", 70, 45, 220)] },
    ] } });
    request.mockResolvedValueOnce({ data: { reports: [
      { rows: [row("BR", 94), row("US", 20), row("(not set)", 6)] },
      { rows: [row("State of Espirito Santo", 85), row("São Paulo", 10), row("Federal District", 2), row("(not set)", 1)] },
    ] } });
    const result = await getSiteAnalytics(actor("MIDIA"), 30);
    expect(result).toMatchObject({
      status: "ready",
      data: {
        current: { visits: 120, active: 72, users: 81, views: 341, clicks: 11, newUsers: 61, events: 988 },
        previous: { visits: 90, clicks: 6 },
        cities: [{ label: "Vitória", count: 25 }],
        geo: {
          world: { places: [
            { code: "BR", label: "Brasil", count: 94 },
            { code: "US", label: "Estados Unidos", count: 20 },
          ], unknown: 6 },
          br: { places: [
            { code: "ES", label: "Espírito Santo", count: 85 },
            { code: "SP", label: "São Paulo", count: 10 },
            { code: "DF", label: "Distrito Federal", count: 2 },
          ], unknown: 1 },
        },
        byClick: [{ label: "WhatsApp", count: 8 }, { label: "Mapa", count: 3 }],
        pages: [{ label: "Início", count: 100 }, { label: "/agenda", count: 54 }],
      },
    });
    const { url, data } = request.mock.calls[0][0];
    expect(url).toBe("https://analyticsdata.googleapis.com/v1beta/properties/123456:batchRunReports");
    expect(data.requests).toHaveLength(5);
    expect(data.requests[0].dateRanges).toEqual([
      { name: "current", startDate: "2026-05-16", endDate: "2026-06-14" },
      { name: "previous", startDate: "2026-04-16", endDate: "2026-05-15" },
    ]);
    expect(data.requests[4].dateRanges).toEqual([{ startDate: "2026-04-16", endDate: "2026-06-14" }]);
    if (result?.status !== "ready") throw new Error("Faltou o relatório");
    const points = result.data.current.points;
    expect(points).toHaveLength(30);
    expect(points[0]).toMatchObject({ date: "2026-05-16", visits: 70 });
    expect(points[1]).toMatchObject({ date: "2026-05-17", visits: 0 });
    expect(points[29]).toMatchObject({ date: "2026-06-14", visits: 50, clicks: 10 });
    expect(data.requests[2].dimensionFilter.filter.inListFilter.values).toContain("registration_click");
    const [countries, states] = request.mock.calls[1][0].data.requests;
    expect(countries.dimensions).toEqual([{ name: "countryId" }]);
    expect(countries.dateRanges).toEqual(data.requests[1].dateRanges);
    expect(states.dateRanges).toEqual(countries.dateRanges);
    expect(states.dimensionFilter.filter).toMatchObject({ fieldName: "countryId", stringFilter: { value: "BR" } });
  });

  it("mostra o portfólio separado de outros sites sem duplicar cliques automáticos", async () => {
    vi.stubEnv("GA4_PROPERTY_ID", "888");
    request.mockResolvedValueOnce({ data: { reports: [
      {}, {}, { rows: [event("portfolio_click", 3), event("outbound_click", 2), event("click", 5)] }, {}, {},
    ] } });
    expect(await getSiteAnalytics(actor("ADMIN"), 7)).toMatchObject({
      status: "ready",
      data: {
        current: { clicks: 5 },
        byClick: [{ label: "Portfólio", count: 3 }, { label: "Outros sites", count: 2 }],
      },
    });
    expect(request.mock.calls[0][0].data.requests[2].dimensionFilter.filter.inListFilter.values).toContain("portfolio_click");
  });

  it("mantém os totais mesmo se a consulta geográfica falhar", async () => {
    vi.stubEnv("GA4_PROPERTY_ID", "777");
    request.mockResolvedValueOnce({ data: { reports: [
      { rows: [metrics("current", 12, 10, 19, 11, 8, 135)] }, {}, {}, {}, {},
    ] } }).mockRejectedValueOnce(new Error("Falha do Google"));
    expect(await getSiteAnalytics(actor("MIDIA"), 7)).toMatchObject({
      status: "ready", data: { current: { visits: 12 }, geo: null },
    });
  });

  it("verifica a permissão e o token do painel mesmo com o relatório em cache", async () => {
    vi.stubEnv("GA4_PROPERTY_ID", "222");
    request.mockResolvedValue(empty);
    expect(await getSiteAnalytics(actor("ADMIN"), 7)).toMatchObject({ status: "ready", data: { current: { visits: 0 }, cities: [] } });
    expect(await getSiteAnalytics(actor("LIDER"), 7)).toBeNull();
    expect(await getSiteAnalytics({ id: "sem-papel", roles: [] }, 7)).toBeNull();
    verified.mockResolvedValue(false);
    expect(await getSiteAnalytics(actor("MIDIA"), 7)).toBeNull();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("distingue configuração ausente ou inválida de um período sem visitas", async () => {
    vi.stubEnv("GA4_PROPERTY_ID", "");
    expect(await getSiteAnalytics(actor("ADMIN"), 7)).toEqual({ status: "missing" });
    vi.stubEnv("GA4_PROPERTY_ID", "G-123");
    expect(await getSiteAnalytics(actor("ADMIN"), 7)).toEqual({ status: "invalid" });
    vi.stubEnv("GA4_PROPERTY_ID", "333");
    vi.stubEnv("GA4_SERVICE_ACCOUNT_JSON", "{");
    expect(await getSiteAnalytics(actor("ADMIN"), 7)).toEqual({ status: "invalid" });
    expect(request).not.toHaveBeenCalled();
  });

  it("não expõe falhas do Google nem reutiliza respostas inválidas", async () => {
    vi.stubEnv("GA4_PROPERTY_ID", "444");
    request.mockRejectedValueOnce(new Error("erro interno")).mockResolvedValueOnce({ data: { reports: [] } });
    expect(await getSiteAnalytics(actor("ADMIN"), 90)).toEqual({ status: "unavailable" });
    expect(await getSiteAnalytics(actor("ADMIN"), 90)).toEqual({ status: "unavailable" });
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("reutiliza consultas por período por 15 minutos", async () => {
    vi.stubEnv("GA4_PROPERTY_ID", "555");
    request.mockResolvedValue(empty);
    await Promise.all([getSiteAnalytics(actor("ADMIN"), 7), getSiteAnalytics(actor("MIDIA"), 7)]);
    await getSiteAnalytics(actor("ADMIN"), 90);
    expect(request).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(15 * 60_000);
    await getSiteAnalytics(actor("ADMIN"), 7);
    expect(request).toHaveBeenCalledTimes(3);
  });

  it("separa hoje do intervalo padrão e muda de dia à meia-noite em São Paulo", async () => {
    vi.stubEnv("GA4_PROPERTY_ID", "666");
    request.mockResolvedValue(empty);
    vi.setSystemTime(new Date("2026-12-16T02:59:00Z"));
    await getSiteAnalytics(actor("ADMIN"), 28);
    await getSiteAnalytics(actor("ADMIN"), 28, true);
    vi.advanceTimersByTime(60_000);
    await getSiteAnalytics(actor("ADMIN"), 28);
    expect(request.mock.calls.map(([body]) => body.data.requests[1].dateRanges[0])).toEqual([
      { startDate: "2026-11-17", endDate: "2026-12-14" },
      { startDate: "2026-11-18", endDate: "2026-12-15" },
      { startDate: "2026-11-18", endDate: "2026-12-15" },
    ]);
  });
});
