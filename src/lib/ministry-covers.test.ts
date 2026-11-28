import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_MINISTRY_COVERS, ministryCover } from "./ministry-covers";

describe("ministryCover", () => {
  it("capa enviada pelo painel tem prioridade sobre a padrão", () => {
    expect(ministryCover({ slug: "kids", coverPath: "https://blob.example/kids.jpg" })?.src).toBe(
      "https://blob.example/kids.jpg"
    );
  });

  it("sem capa enviada, usa a padrão do ministério pelo slug", () => {
    expect(ministryCover({ slug: "louvor", coverPath: null })?.src).toBe("/ministerios/louvor.jpg");
  });

  it("ministério sem capa nenhuma fica sem foto", () => {
    expect(ministryCover({ slug: "novo-ministerio", coverPath: null })).toBe(null);
  });

  it("toda capa padrão existe em public/ e tem texto alternativo", () => {
    for (const cover of Object.values(DEFAULT_MINISTRY_COVERS)) {
      expect(existsSync(join(process.cwd(), "public", cover.src))).toBe(true);
      expect(cover.alt.length > 0).toBe(true);
    }
  });
});
