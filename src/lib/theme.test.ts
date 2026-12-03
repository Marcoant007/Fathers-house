import { describe, expect, it } from "vitest";
import {
  accentVars,
  CLASSIC_PALETTE,
  COLOR_STYLE_KEYS,
  contrast,
  DEFAULT_ACCENT,
  iconOnAccent,
  isColorStyle,
  isVeryLight,
  luminance,
  onAccent,
  sitePalette,
} from "./theme";

describe("accent theme helpers", () => {
  it("calculates luminance for black and white", () => {
    expect(luminance("#000000")).toBe(0);
    expect(luminance("#FFFFFF")).toBe(1);
  });

  it("uses the default accent when luminance receives invalid hex", () => {
    expect(luminance("gold")).toBe(luminance(DEFAULT_ACCENT));
  });

  it("chooses a readable foreground for light and dark accents", () => {
    expect(onAccent("#FFFFFF")).toBe("#141414");
    expect(onAccent("#000000")).toBe("#FFFFFF");
  });

  it("flags very light colors", () => {
    expect(isVeryLight("#FFFFFF")).toBe(true);
    expect(isVeryLight("#000000")).toBe(false);
  });

  it("returns CSS variables for a valid accent", () => {
    expect(accentVars("#3B6FE0")).toEqual({
      "--accent": "#3B6FE0",
      "--on-accent": "#FFFFFF",
      "--on-accent-icon": "#FFFFFF",
    });
  });

  it("falls back to the default accent for invalid CSS values", () => {
    expect(accentVars("red")).toEqual({
      "--accent": DEFAULT_ACCENT,
      "--on-accent": onAccent(DEFAULT_ACCENT),
      "--on-accent-icon": iconOnAccent(DEFAULT_ACCENT),
    });
  });

  it("ícone sobre o destaque: branco quando dá 3:1, escuro nas cores claras", () => {
    expect(iconOnAccent("#2FA36B")).toBe("#FFFFFF"); // verde: texto é escuro, mas o ícone pode ser branco
    expect(iconOnAccent("#E5484D")).toBe("#FFFFFF");
    expect(iconOnAccent("#3B6FE0")).toBe("#FFFFFF");
    expect(iconOnAccent("#7C5CDB")).toBe("#FFFFFF");
    expect(iconOnAccent("#FFC53D")).toBe("#141414");
    expect(iconOnAccent("#FF7A1A")).toBe("#141414");
  });
});
describe("site color styles", () => {
  const ACCENTS = ["#14B366", "#FFC53D", "#FF7A1A", "#E5484D", "#3B6FE0", "#2FA36B", "#7C5CDB", "#808080", "#000000", "#FFFFFF"];

  it("keeps the classic look untouched", () => {
    expect(sitePalette("#14B366", "classico")).toEqual(CLASSIC_PALETTE);
  });

  it("recognizes only the known styles", () => {
    expect(isColorStyle("tons")).toBe(true);
    expect(isColorStyle("neon")).toBe(false);
    expect(isColorStyle(undefined)).toBe(false);
  });

  it("matches the approved mockup for the church green", () => {
    expect(sitePalette("#14B366", "destaque")["--band"]).toBe("#0E3A29");
    expect(sitePalette("#14B366", "tons")["--site-soft"]).toBe("#E0F5EB");
  });

  it("keeps AA contrast for every accent and style", () => {
    for (const accent of ACCENTS) {
      for (const style of COLOR_STYLE_KEYS) {
        const p = sitePalette(accent, style);
        // faixas escuras: texto branco e o cinza-claro (text-soft-dark)
        expect(contrast(p["--band"], "#FFFFFF") >= 4.5).toBe(true);
        expect(contrast(p["--band"], "#BDBDB8") >= 4.5).toBe(true);
        // fundos claros: texto preto e o cinza (text-soft)
        for (const bg of [p["--site-soft"], p["--site-photo"], p["--tag"], p["--site-bg"]]) {
          expect(contrast(bg, "#55554F") >= 4.5).toBe(true);
        }
        expect(contrast(p["--tag"], p["--tag-ink"]) >= 4.5).toBe(true);
        if (p["--eyebrow"].startsWith("#")) expect(contrast(p["--eyebrow"], p["--site-bg"]) >= 4.5).toBe(true);
        expect(contrast(p["--label"], p["--site-bg"]) >= 4.5).toBe(true);
      }
    }
  });
});
