import { describe, expect, it } from "vitest";
import {
  closesAtFromDate,
  countByFilter,
  filterRegistrations,
  isRegistrationFilter,
  dateInputFromClosesAt,
  formatPhone,
  groupNotes,
  normalizePhone,
  orderByGroup,
  registrationHref,
  registrationState,
  spotsLeft,
} from "./registration-rules";
import { registrationSchema } from "./schemas/registration";
import { eventSchema } from "./schemas/event";

describe("normalizePhone / formatPhone", () => {
  it("aceita celular com DDD, com ou sem +55 e máscara", () => {
    expect(normalizePhone("(27) 99999-0000")).toBe("5527999990000");
    expect(normalizePhone("+55 27 99999-0000")).toBe("5527999990000");
    expect(normalizePhone("27 3333-4444")).toBe("552733334444");
  });

  it("recusa sem DDD ou estrangeiro", () => {
    expect(normalizePhone("99999-0000")).toBeNull();
    expect(normalizePhone("+1 415 555 0000")).toBeNull();
    expect(normalizePhone("")).toBeNull();
  });

  it("formata pra exibir", () => {
    expect(formatPhone("5527999990000")).toBe("(27) 99999-0000");
    expect(formatPhone("552733334444")).toBe("(27) 3333-4444");
  });
});

describe("prazo de inscrição", () => {
  it("dia escolhido fecha às 23h59 de Brasília e volta pro mesmo dia no input", () => {
    const closes = closesAtFromDate("2026-11-26")!;
    expect(closes.toISOString()).toBe("2026-11-27T02:59:59.000Z");
    expect(dateInputFromClosesAt(closes)).toBe("2026-11-26");
    expect(closesAtFromDate("26/11/2026")).toBeNull();
  });
});

describe("registrationState", () => {
  const base = {
    status: "PUBLISHED",
    registrationMode: "INTERNAL",
    startsAt: new Date("2026-11-27T23:00:00Z"),
    registrationClosesAt: null,
    capacity: null,
  };
  const now = new Date("2026-11-25T15:00:00Z");

  it("aberta sem limite", () => {
    expect(registrationState(base, 500, now)).toBe("open");
  });
  it("esgotada quando as pessoas chegam nas vagas", () => {
    expect(registrationState({ ...base, capacity: 30 }, 29, now)).toBe("open");
    expect(registrationState({ ...base, capacity: 30 }, 30, now)).toBe("full");
  });
  it("encerra no prazo, ou no início do evento se não tiver prazo", () => {
    expect(registrationState({ ...base, registrationClosesAt: new Date("2026-11-25T14:00:00Z") }, 0, now)).toBe(
      "closed"
    );
    expect(registrationState(base, 0, new Date("2026-11-27T23:00:00Z"))).toBe("closed");
  });
  it("rascunho ou sem formulário do site não recebe inscrição", () => {
    expect(registrationState({ ...base, status: "DRAFT" }, 0, now)).toBe("disabled");
    expect(registrationState({ ...base, registrationMode: "EXTERNAL" }, 0, now)).toBe("disabled");
  });
  it("vagas que sobram", () => {
    expect(spotsLeft(30, 28)).toBe(2);
    expect(spotsLeft(30, 31)).toBe(0);
    expect(spotsLeft(null, 10)).toBeNull();
  });
});

describe("registrationHref", () => {
  it("formulário do site, link externo ou nada", () => {
    expect(registrationHref({ slug: "cafe", registrationMode: "INTERNAL", registrationUrl: null })).toEqual({
      href: "/agenda/cafe/inscricao",
      external: false,
    });
    expect(
      registrationHref({ slug: "x", registrationMode: "EXTERNAL", registrationUrl: "https://forms.gle/a" })
    ).toEqual({ href: "https://forms.gle/a", external: true });
    expect(registrationHref({ slug: "x", registrationMode: "NONE", registrationUrl: null })).toBeNull();
  });
});

describe("registrationSchema", () => {
  const valid = {
    name: "Maria Souza",
    phone: "(27) 99999-0000",
    partySize: "2",
    firstTime: "sim",
    consent: "on",
    source: "qr",
    companions: [{ name: "João Souza", phone: "27 98888-1111", firstTime: false }],
  };

  it("normaliza o WhatsApp e converte os extras", () => {
    const r = registrationSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.phone).toBe("5527999990000");
      expect(r.data.partySize).toBe(2);
      expect(r.data.firstTime).toBe(true);
    }
  });

  it("exige consentimento e WhatsApp válido", () => {
    expect(registrationSchema.safeParse({ ...valid, consent: "" }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...valid, phone: "123" }).success).toBe(false);
  });

  it("pede nome e WhatsApp de cada acompanhante (2 pessoas = 1 acompanhante)", () => {
    const missing = registrationSchema.safeParse({ ...valid, companions: [] });
    expect(missing.success).toBe(false);
    expect(!missing.success && missing.error.issues.map((i) => String(i.path[0]))).toEqual([
      "companion2Name",
      "companion2Phone",
    ]);
    const badPhone = registrationSchema.safeParse({
      ...valid,
      partySize: "3",
      companions: [valid.companions[0], { name: "Ana", phone: "123", firstTime: null }],
    });
    expect(!badPhone.success && String(badPhone.error.issues[0].path[0])).toBe("companion3Phone");
    const ok = registrationSchema.safeParse({
      ...valid,
      companions: [{ name: "  João Souza  ", phone: "(27) 98888-1111", firstTime: true }],
    });
    expect(ok.success && ok.data.companions).toEqual([{ name: "João Souza", phone: "5527988881111", firstTime: true }]);
  });

  it("acompanhante pode usar o mesmo WhatsApp de quem inscreve (criança, sem celular)", () => {
    const r = registrationSchema.safeParse({
      ...valid,
      companions: [{ name: "Pedrinho", phone: valid.phone, firstTime: null }],
    });
    expect(r.success && r.data.companions[0].phone).toBe("5527999990000");
  });

  it("só eu: não pede acompanhante e ignora o que sobrou", () => {
    const r = registrationSchema.safeParse({ ...valid, partySize: "1", companions: [{ name: "sobrou", phone: "", firstTime: null }] });
    expect(r.success && r.data.companions).toEqual([]);
  });

  it("origem desconhecida vira 'site'", () => {
    const r = registrationSchema.safeParse({ ...valid, source: "hack" });
    expect(r.success && r.data.source).toBe("site");
  });
});

describe("eventSchema — inscrições", () => {
  const event = { title: "Café com o Pastor", startsAt: "2026-11-27T20:00:00-03:00", endsAt: "2026-11-27T22:00:00-03:00" };

  it("link externo exige o link", () => {
    expect(eventSchema.safeParse({ ...event, registrationMode: "EXTERNAL" }).success).toBe(false);
    expect(
      eventSchema.safeParse({ ...event, registrationMode: "EXTERNAL", registrationUrl: "https://forms.gle/a" }).success
    ).toBe(true);
  });

  it("formulário do site com vagas opcionais", () => {
    expect(eventSchema.safeParse({ ...event, registrationMode: "INTERNAL", capacity: "" }).success).toBe(true);
    const r = eventSchema.safeParse({ ...event, registrationMode: "INTERNAL", capacity: "30" });
    expect(r.success && r.data.capacity).toBe(30);
    expect(eventSchema.safeParse({ ...event, registrationMode: "INTERNAL", capacity: "0" }).success).toBe(false);
  });
});

describe("filterRegistrations / countByFilter", () => {
  const at = new Date("2026-11-27T23:00:00Z");
  const list = [
    { id: "1", name: "João Silva", phone: "5527988740756", status: "CONFIRMED", firstTime: true, checkedInAt: at },
    { id: "2", name: "Maria Souza", phone: "5527999990000", status: "CONFIRMED", firstTime: false, checkedInAt: null },
    { id: "3", name: "Ana Paula", phone: "5527911112222", status: "CONFIRMED", firstTime: true, checkedInAt: null },
    { id: "4", name: "Pedro Lima", phone: "5527933334444", status: "CANCELLED", firstTime: true, checkedInAt: null },
    { id: "5", name: "Lucas", phone: "5527955556666", status: "CONFIRMED", firstTime: null, checkedInAt: null },
  ];
  const ids = (rows: { id: string }[]) => rows.map((r) => r.id);

  it("separa primeira vez, já frequenta, presença e canceladas", () => {
    expect(ids(filterRegistrations(list, "todos"))).toEqual(["1", "2", "3", "4", "5"]);
    expect(ids(filterRegistrations(list, "primeira-vez"))).toEqual(["1", "3"]);
    expect(ids(filterRegistrations(list, "ja-frequenta"))).toEqual(["2"]);
    expect(ids(filterRegistrations(list, "presentes"))).toEqual(["1"]);
    expect(ids(filterRegistrations(list, "faltam"))).toEqual(["2", "3", "5"]);
    expect(ids(filterRegistrations(list, "canceladas"))).toEqual(["4"]);
  });

  it("busca por nome sem acento ou por pedaço do WhatsApp", () => {
    expect(ids(filterRegistrations(list, "todos", "joao"))).toEqual(["1"]);
    expect(ids(filterRegistrations(list, "todos", "  ANA "))).toEqual(["3"]);
    expect(ids(filterRegistrations(list, "todos", "(27) 98874"))).toEqual(["1"]);
    expect(ids(filterRegistrations(list, "primeira-vez", "maria"))).toEqual([]);
  });

  it("busca também pelo nome de quem vem junto", () => {
    const withCompanion = [{ ...list[1], companions: ["Bárbara Souza"] }];
    expect(ids(filterRegistrations(withCompanion, "todos", "barbara"))).toEqual(["2"]);
  });

  it("conta cada filtro respeitando a busca", () => {
    expect(countByFilter(list)).toEqual({
      todos: 5, "primeira-vez": 2, "ja-frequenta": 1, presentes: 1, faltam: 3, canceladas: 1,
    });
    expect(countByFilter(list, "a").todos).toBe(5);
    expect(countByFilter(list, "silva")["primeira-vez"]).toBe(1);
  });

  it("só aceita filtros conhecidos", () => {
    expect(isRegistrationFilter("primeira-vez")).toBe(true);
    expect(isRegistrationFilter("qualquer")).toBe(false);
    expect(isRegistrationFilter(undefined)).toBe(false);
  });
});

describe("grupos de inscrição", () => {
  const row = (id: string, name: string, groupLeaderId: string | null = null, companions: string[] = []) => ({
    id,
    name,
    groupLeaderId,
    companions,
  });

  it("põe os acompanhantes logo abaixo de quem inscreveu", () => {
    const rows = [row("a", "Ana"), row("b", "Bruno"), row("a1", "Clara", "a"), row("a2", "Davi", "a")];
    expect(orderByGroup(rows).map((r) => r.id)).toEqual(["a", "a1", "a2", "b"]);
  });

  it("acompanhante sem o líder na lista fica onde estava", () => {
    const rows = [row("b", "Bruno"), row("x1", "Eva", "x")];
    expect(orderByGroup(rows).map((r) => r.id)).toEqual(["b", "x1"]);
  });

  it("escreve quem veio com quem (e mantém o texto das inscrições antigas)", () => {
    const notes = groupNotes([row("a", "Ana"), row("a1", "Clara", "a"), row("a2", "Davi", "a"), row("o", "Olga", null, ["Paulo"])]);
    expect(notes.get("a")).toBe("Trouxe Clara, Davi");
    expect(notes.get("a1")).toBe("Veio com Ana");
    expect(notes.get("o")).toBe("Vem com: Paulo");
  });
});
