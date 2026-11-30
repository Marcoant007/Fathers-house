import { describe, expect, it } from "vitest";
import { blockKey, dayKey, priorityBlocks } from "./roster-priority";

const recepcao = { ministryId: "rec", ministryName: "Recepção & Staff", priority: true };
const kids = { ministryId: "kids", ministryName: "Kids", priority: false };
// Domingo 07/12/2026: 10h e 18h em Brasília
const morning = new Date("2026-12-07T13:00:00Z");
const night = new Date("2026-12-07T21:00:00Z");

describe("priorityBlocks", () => {
  it("quem está na Recepção num dia fica bloqueado pro Kids o dia todo (manhã e noite)", () => {
    const blocks = priorityBlocks([{ ...recepcao, volunteerId: "ana", startsAt: morning }], "kids");
    expect(blocks.get(blockKey(dayKey(night), "ana"))).toBe("Recepção & Staff");
    expect(dayKey(morning)).toBe(dayKey(night));
  });
  it("ministério sem prioridade não bloqueia ninguém", () => {
    expect(priorityBlocks([{ ...kids, volunteerId: "ana", startsAt: morning }], "rec").size).toBe(0);
  });
  it("a própria Recepção não se bloqueia", () => {
    expect(priorityBlocks([{ ...recepcao, volunteerId: "ana", startsAt: morning }], "rec").size).toBe(0);
  });
  it("outro dia continua livre", () => {
    const blocks = priorityBlocks([{ ...recepcao, volunteerId: "ana", startsAt: morning }], "kids");
    expect(blocks.has(blockKey(dayKey(new Date("2026-12-09T22:00:00Z")), "ana"))).toBe(false);
  });
  it("usa o dia de Brasília: 22h de sábado não é domingo", () => {
    // sábado 06/12 22h em Brasília = domingo 01h UTC
    expect(dayKey(new Date("2026-12-07T01:00:00Z"))).toBe("2026-12-06");
  });
});
