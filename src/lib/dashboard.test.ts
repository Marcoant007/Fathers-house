import { describe, expect, it } from "vitest";
import {
  answeredLevel,
  crossMinistryLoad,
  functionRisk,
  loadLevel,
  pickDashboardPeriod,
  reminderMessage,
  rosterSummary,
  rosterTarget,
} from "./dashboard";

describe("pickDashboardPeriod", () => {
  const now = new Date("2026-11-29T13:00:00Z");
  const p = (month: string, closesAt: string) => ({ month, closesAt: new Date(closesAt) });
  it("prefere o mês que vem", () => {
    expect(pickDashboardPeriod([p("2026-11", "2026-10-25T00:00:00Z"), p("2026-12", "2026-11-25T00:00:00Z")], now)?.month).toBe("2026-12");
  });
  it("sem o mês que vem, usa o deste mês", () => {
    expect(pickDashboardPeriod([p("2026-11", "2026-10-25T00:00:00Z")], now)?.month).toBe("2026-11");
  });
  it("senão, o primeiro ainda aberto", () => {
    expect(pickDashboardPeriod([p("2027-03", "2027-02-25T00:00:00Z"), p("2027-02", "2027-01-25T00:00:00Z")], now)?.month).toBe("2027-02");
  });
  it("nada aberto nem próximo: nenhum", () => {
    expect(pickDashboardPeriod([p("2026-08", "2026-07-25T00:00:00Z")], now)).toBe(null);
  });
});

describe("rosterSummary", () => {
  const base = { teamIds: ["a", "b", "c", "d"], answeredIds: new Set(["a", "b", "x"]), target: 0, published: false };
  it("conta só quem é da equipe", () => {
    const s = rosterSummary({ ...base, slots: [] });
    expect(s.answered).toBe(2);
    expect(s.missing).toBe(2);
  });
  it("sem ninguém escalado: não começou, sem contar vagas", () => {
    const s = rosterSummary({ ...base, slots: [{ id: "1", skipped: false, assigned: 0 }] });
    expect(s.status).toBe("none");
    expect(s.gaps).toBe(null);
  });
  it("rascunho conta dia sem ninguém (sem meta) e ignora dia que não serve", () => {
    const s = rosterSummary({
      ...base,
      slots: [
        { id: "1", skipped: false, assigned: 2 },
        { id: "2", skipped: false, assigned: 0 },
        { id: "3", skipped: true, assigned: 0 },
      ],
    });
    expect(s.status).toBe("draft");
    expect(s.gaps).toBe(1);
  });
  it("com meta, conta dia abaixo da meta; publicada vence rascunho", () => {
    const s = rosterSummary({ ...base, target: 3, published: true, slots: [{ id: "1", skipped: false, assigned: 2 }] });
    expect(s.status).toBe("published");
    expect(s.gaps).toBe(1);
  });
});

describe("rosterTarget", () => {
  it("soma das funções vence a meta geral", () => {
    expect(rosterTarget(2, [{ perService: 1 }, { perService: 3 }])).toBe(4);
    expect(rosterTarget(2, [{ perService: 0 }])).toBe(2);
    expect(rosterTarget(0, [])).toBe(0);
  });
});

describe("níveis", () => {
  it("carga, respostas e funções", () => {
    expect(loadLevel(2)).toBe("ok");
    expect(loadLevel(3)).toBe("warning");
    expect(loadLevel(5)).toBe("danger");
    expect(answeredLevel(4, 10)).toBe("danger");
    expect(answeredLevel(7, 10)).toBe("warning");
    expect(answeredLevel(8, 10)).toBe("ok");
    expect(answeredLevel(0, 0)).toBe("ok");
    expect(functionRisk(1)).toBe("danger");
    expect(functionRisk(2)).toBe("warning");
    expect(functionRisk(5)).toBe("ok");
  });
});

describe("crossMinistryLoad", () => {
  it("só quem serve em 2+ ministérios, mais vezes primeiro", () => {
    const r = crossMinistryLoad([
      { volunteerId: "a", ministryId: "m1" },
      { volunteerId: "a", ministryId: "m1" },
      { volunteerId: "b", ministryId: "m1" },
      { volunteerId: "b", ministryId: "m2" },
      { volunteerId: "c", ministryId: "m1" },
      { volunteerId: "a", ministryId: "m2" },
    ]);
    expect(r.map((x) => x.volunteerId).join(",")).toBe("a,b");
    expect(r[0].times).toBe(3);
  });
});

describe("reminderMessage", () => {
  const base = { monthName: "dezembro", deadline: "quarta, 25/11", url: "https://x/escala/2026-12" };
  it("lista quem falta", () => {
    const m = reminderMessage({ ...base, missingFirstNames: ["Ana", "Bia", "Caio"] });
    expect(m).toContain("Ainda faltam 3 pessoas: Ana, Bia e Caio.");
    expect(m).toContain("https://x/escala/2026-12");
  });
  it("uma pessoa só", () => {
    expect(reminderMessage({ ...base, missingFirstNames: ["Ana"] })).toContain("Falta só Ana responder.");
  });
});
