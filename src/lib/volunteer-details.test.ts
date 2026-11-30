import { describe, expect, it } from "vitest";
import { ageOn, birthFromDate, birthdayStatus, birthdayWhen, nextBirthday, convertedYearFrom, parseMaritalStatus } from "./volunteer-details";

describe("parseMaritalStatus", () => {
  it("entende as opções da planilha", () => {
    expect(parseMaritalStatus("Casado(a) no cartório")).toBe("MARRIED");
    expect(parseMaritalStatus("Casada")).toBe("MARRIED");
    expect(parseMaritalStatus("Solteiro(a)")).toBe("SINGLE");
    expect(parseMaritalStatus("Amasiado(a)")).toBe("STABLE_UNION");
    expect(parseMaritalStatus("")).toBe(null);
    expect(parseMaritalStatus("outro")).toBe(null);
  });
});

describe("birthFromDate", () => {
  const now = new Date("2026-11-26T12:00:00Z");
  it("guarda dia, mês e ano", () => {
    expect(birthFromDate(new Date(Date.UTC(1990, 2, 12)), now)).toEqual({ day: 12, month: 3, year: 1990 });
  });
  it("ano que veio pronto do formulário (2026) vira 'sem ano'", () => {
    expect(birthFromDate(new Date(Date.UTC(2026, 6, 5)), now)).toEqual({ day: 5, month: 7, year: null });
  });
  it("sem data, nada", () => {
    expect(birthFromDate(null, now)).toBe(null);
  });
});

describe("convertedYearFrom", () => {
  it("anos de conversão viram o ano aproximado", () => {
    expect(convertedYearFrom("10 anos", 2026)).toBe(2016);
    expect(convertedYearFrom(3, 2026)).toBe(2023);
    expect(convertedYearFrom("2010", 2026)).toBe(2010);
    expect(convertedYearFrom("não sei", 2026)).toBe(null);
  });
});

describe("aniversário", () => {
  const now = new Date("2026-11-26T12:00:00Z"); // 26/11 em Brasília
  it("hoje, neste mês ou não", () => {
    expect(birthdayStatus(26, 11, now)).toBe("today");
    expect(birthdayStatus(3, 11, now)).toBe("month");
    expect(birthdayStatus(3, 12, now)).toBe(null);
    expect(birthdayStatus(null, null, now)).toBe(null);
  });
  it("idade só com ano conhecido", () => {
    expect(ageOn({ day: 27, month: 11, year: 1990 }, now)).toBe(35);
    expect(ageOn({ day: 26, month: 11, year: 1990 }, now)).toBe(36);
    expect(ageOn({ day: 1, month: 1, year: null }, now)).toBe(null);
  });
});

describe("nextBirthday", () => {
  // 29/11/2026, 10h em Brasília
  const now = new Date("2026-11-29T13:00:00Z");
  it("hoje é 0 dias e conta a idade que faz", () => {
    expect(nextBirthday({ day: 29, month: 11, year: 1990 }, now)).toEqual({ daysUntil: 0, turning: 36 });
  });
  it("aniversário que já passou vai pro ano que vem (virada de ano)", () => {
    expect(nextBirthday({ day: 3, month: 1, year: null }, now)).toEqual({ daysUntil: 35, turning: null });
    expect(nextBirthday({ day: 28, month: 11, year: 2000 }, now).turning).toBe(27);
  });
  it("29/02 cai em 28/02 em ano que não é bissexto", () => {
    expect(nextBirthday({ day: 29, month: 2, year: null }, now).daysUntil).toBe(91);
  });
  it("usa o dia de Brasília, não o UTC", () => {
    // 30/11 01h UTC ainda é 29/11 em Brasília
    expect(nextBirthday({ day: 29, month: 11, year: null }, new Date("2026-11-30T01:00:00Z")).daysUntil).toBe(0);
  });
});

describe("birthdayWhen", () => {
  const now = new Date("2026-11-29T13:00:00Z"); // domingo
  const b = { day: 1, month: 12, year: null };
  it("hoje, amanhã, dia da semana e data", () => {
    expect(birthdayWhen(b, 0, now)).toBe("Hoje");
    expect(birthdayWhen(b, 1, now)).toBe("Amanhã");
    expect(birthdayWhen(b, 2, now)).toBe("terça");
    expect(birthdayWhen({ day: 25, month: 12, year: null }, 26, now)).toBe("25/12");
  });
});
