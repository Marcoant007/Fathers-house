import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ABOUT_MODELS, defaultAboutAppearance, defaultHomeAppearance, HOME_MODELS } from "@/lib/page-appearance";
import { aboutAppearanceSchema, homeAppearanceSchema } from "@/lib/schemas/page-appearance";
import { aboutExample, aboutHasPreviewContent, EXAMPLE_MEDIA, homeExample, homeHasPreviewContent } from "./preview-examples";
import { DEFAULT_ABOUT_IMAGE, DEFAULT_HERO_IMAGE } from "@/lib/site-config";

describe("exemplos da prévia de Aparência", () => {
  it.each(HOME_MODELS)("preenche um exemplo válido para $label", ({ key }) => {
    const value = homeExample(key);
    expect(homeAppearanceSchema.safeParse(value).success).toBe(true);
    expect(value.model).toBe(key);
  });
  it.each(ABOUT_MODELS)("preenche as seções de demonstração para $label", ({ key }) => {
    const value = aboutExample(key);
    expect(aboutAppearanceSchema.safeParse(value).success).toBe(true);
    expect(value.sections.length).toBeGreaterThan(0);
    expect(value.sections.every((section) => section.visible)).toBe(true);
  });
  it("usa arquivos locais existentes e um vídeo leve", () => {
    for (const path of Object.values(EXAMPLE_MEDIA)) expect(existsSync(resolve("public", path.slice(1)))).toBe(true);
    expect(statSync(resolve("public", EXAMPLE_MEDIA.video.slice(1))).size).toBeLessThan(1024 * 1024);
  });
  it("não usa a foto removida nos padrões ou nos dez modelos de exemplo", () => {
    const media = JSON.stringify({ defaults: [DEFAULT_ABOUT_IMAGE, DEFAULT_HERO_IMAGE], home: HOME_MODELS.map(({ key }) => homeExample(key)), about: ABOUT_MODELS.map(({ key }) => aboutExample(key)) });
    expect(media.toLowerCase()).not.toContain("telmo");
  });
  it("distingue modelos vazios do conteúdo iniciado pela equipe", () => {
    const home = defaultHomeAppearance();
    expect(homeHasPreviewContent(home)).toBe(true);
    for (const { key } of HOME_MODELS.filter((model) => model.key !== "classic")) expect(homeHasPreviewContent({ ...home, model: key })).toBe(false);
    home.model = "photo"; home.photo.title = "Texto da equipe";
    expect(homeHasPreviewContent(home)).toBe(true);
    const about = defaultAboutAppearance();
    expect(aboutHasPreviewContent(about)).toBe(true);
    expect(aboutHasPreviewContent({ ...about, model: "family" })).toBe(true);
    about.sections = about.sections.filter((section) => section.kind !== "gallery" && section.kind !== "leadership" && section.kind !== "timeline");
    for (const { key } of ABOUT_MODELS.filter((model) => model.key !== "institutional")) expect(aboutHasPreviewContent({ ...about, model: key })).toBe(false);
    about.model = "editorial"; about.title = "Título da equipe";
    expect(aboutHasPreviewContent(about)).toBe(true);
  });
  it("não modifica dados do formulário nem compartilha arrays entre exemplos", () => {
    const home = defaultHomeAppearance(), about = defaultAboutAppearance();
    const before = JSON.stringify({ home, about });
    homeExample(home.model).carousel.slides.pop();
    aboutExample(about.model).sections.pop();
    expect(JSON.stringify({ home, about })).toBe(before);
    expect(homeExample("carousel").carousel.slides).toHaveLength(3);
    expect(aboutExample("institutional").sections).toHaveLength(4);
  });
  it("demonstra trajetória e liderança sem inventar datas ou nomes institucionais", () => {
    const timeline = aboutExample("journey").sections.find((section) => section.kind === "timeline");
    expect(timeline?.kind === "timeline" && timeline.events.every((event) => event.year === "Ano")).toBe(true);
    const leadership = aboutExample("leadership").sections.find((section) => section.kind === "leadership");
    expect(leadership?.kind === "leadership" && leadership.people.every((person) => person.name.startsWith("Nome "))).toBe(true);
  });
});
