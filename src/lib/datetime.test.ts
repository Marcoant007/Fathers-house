import { describe, expect, it } from "vitest";
import { calendarEnd, fromSaoPauloInput, parseSaoPauloInput, resolveEventEnd, toSaoPauloInput } from "./datetime";
import { formatEventRange } from "./format";
import { eventSchema } from "./schemas/event";
import { announcementSchema } from "./schemas/announcement";
import { liveStreamSchema } from "./schemas/live";

describe("datetime-local em horário de Brasília", () => {
  it("20h digitado é 23h UTC, em qualquer fuso de servidor", () => {
    expect(fromSaoPauloInput("2026-11-27T20:00")?.toISOString()).toBe("2026-11-27T23:00:00.000Z");
    expect(fromSaoPauloInput("2026-11-27T22:30:15")?.toISOString()).toBe("2026-11-28T01:30:15.000Z");
  });

  it("ida e volta dá o mesmo valor no campo", () => {
    const date = fromSaoPauloInput("2026-11-27T20:00")!;
    expect(toSaoPauloInput(date)).toBe("2026-11-27T20:00");
    expect(toSaoPauloInput(new Date("2026-11-28T02:59:00Z"))).toBe("2026-11-27T23:59");
  });

  it("vazio, inválido ou com fuso explícito", () => {
    expect(toSaoPauloInput(null)).toBe("");
    expect(fromSaoPauloInput("27/11/2026 20:00")).toBeNull();
    expect(parseSaoPauloInput("2026-11-27T20:00:00-03:00")).toBe("2026-11-27T20:00:00-03:00");
  });
});

describe("schemas leem o campo como horário de Brasília", () => {
  it("evento", () => {
    const r = eventSchema.safeParse({ title: "Café com o Pastor", startsAt: "2026-11-27T20:00", endsAt: "2026-11-27T22:00" });
    expect(r.success && r.data.startsAt.toISOString()).toBe("2026-11-27T23:00:00.000Z");
    expect(r.success && r.data.endsAt?.toISOString()).toBe("2026-11-28T01:00:00.000Z");
  });

  it("aviso", () => {
    const r = announcementSchema.safeParse({ title: "Aviso", publishAt: "2026-11-25T08:00", unpublishAt: "2026-11-30T23:59" });
    expect(r.success && r.data.publishAt.toISOString()).toBe("2026-11-25T11:00:00.000Z");
    expect(r.success && r.data.unpublishAt?.toISOString()).toBe("2026-12-01T02:59:00.000Z");
  });

  it("live (menu Live)", () => {
    const r = liveStreamSchema.safeParse({
      title: "Culto da Família",
      startsAt: "2026-11-29T18:00",
      youtubeUrl: "https://youtu.be/abc",
      spotifyUrl: "",
      description: "",
      visible: true,
    });
    expect(r.success && r.data.startsAt.toISOString()).toBe("2026-11-29T21:00:00.000Z");
  });
});

describe("término do evento é opcional", () => {
  const start = fromSaoPauloInput("2026-12-13T06:00")!;

  it("schema aceita término vazio, mas recusa término antes do começo", () => {
    const empty = eventSchema.safeParse({ title: "Família Run", startsAt: "2026-12-13T06:00", endsAt: "" });
    expect(empty.success).toBe(true);
    expect(empty.success && empty.data.endsAt).toBe(undefined);
    const before = eventSchema.safeParse({ title: "Família Run", startsAt: "2026-12-13T06:00", endsAt: "2026-12-13T05:00" });
    expect(before.success).toBe(false);
  });

  it("sem término: guarda o fim do dia (Brasília) e marca hasEndTime = false", () => {
    const r = resolveEventEnd(start, undefined);
    expect(r.hasEndTime).toBe(false);
    expect(toSaoPauloInput(r.endsAt)).toBe("2026-12-13T23:59");
    expect(r.endsAt.getTime() > start.getTime()).toBe(true);
    const late = fromSaoPauloInput("2026-12-13T23:59")!;
    expect(resolveEventEnd(late, undefined).endsAt.getTime() > late.getTime()).toBe(true);
  });

  it("com término: usa o informado", () => {
    const end = fromSaoPauloInput("2026-12-13T10:00")!;
    expect(resolveEventEnd(start, end)).toEqual({ endsAt: end, hasEndTime: true });
  });

  it("site mostra só o começo e a agenda do celular marca 1h", () => {
    const { endsAt } = resolveEventEnd(start, undefined);
    expect(formatEventRange(start, endsAt, false)).toBe("Dom 13/12, 6h");
    expect(formatEventRange(start, fromSaoPauloInput("2026-12-13T10:00")!)).toBe("Dom 13/12, 6h → 10h");
    expect(toSaoPauloInput(calendarEnd({ startsAt: start, endsAt, hasEndTime: false }))).toBe("2026-12-13T07:00");
  });
});
