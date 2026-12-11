import { describe, expect, it } from "vitest";
import { aboutAppearanceSchema, appearanceLink, appearanceMedia, homeAppearanceSchema, SECTION_KINDS } from "@/lib/schemas/page-appearance";
import { defaultAboutAppearance, defaultHomeAppearance, emptyPhoto, moveItem, newAboutSection, readAboutAppearance, readHomeAppearance } from "@/lib/page-appearance";
import { videoUploadError } from "@/lib/appearance-upload";

describe("compatibilidade de aparência", () => {
  it("mantém os modelos e os textos originais sem configurações novas", () => {
    expect(readHomeAppearance(null).model).toBe("classic");
    const about = readAboutAppearance(null);
    expect(about.model).toBe("institutional");
    expect(about.sections.map((s) => s.kind)).toEqual(["history", "vision", "beliefs", "leadership", "legal"]);
    expect(about.sections.every((s) => s.visible)).toBe(true);
    expect(about.sections.find((s) => s.kind === "leadership")).toMatchObject({ people: [] });
  });
  it("usa fallback seguro para configurações inválidas ou versões desconhecidas", () => {
    expect(readHomeAppearance({ version: 99 }).model).toBe("classic");
    expect(readAboutAppearance({ sections: "inválido" }).model).toBe("institutional");
  });
  it("não compartilha estado mutável entre configurações padrão", () => {
    const first = defaultAboutAppearance(); first.sections.pop();
    expect(defaultAboutAppearance().sections).toHaveLength(5);
  });
});
describe("contratos da página inicial", () => {
  it("aceita os cinco modelos sem apagar o conteúdo de outros modelos", () => {
    const value = defaultHomeAppearance();
    value.photo = { ...emptyPhoto(), image: "/foto.jpg", title: "Título cadastrado" };
    value.split.image = "/foto.jpg";
    value.video = { ...value.video, src: "/video.mp4", poster: "/foto.jpg" };
    value.carousel.slides = [{ ...emptyPhoto(), id: "slide-1", image: "/banner.jpg" }];
    for (const model of ["classic", "photo", "carousel", "video", "split"] as const) {
      const saved = homeAppearanceSchema.parse({ ...value, model });
      expect(saved.photo.title).toBe("Título cadastrado");
      expect(saved.carousel.slides[0].image).toBe("/banner.jpg");
    }
  });
  it("aceita arte sem textos, botões ou imagem mobile", () => {
    const value = defaultHomeAppearance(); value.model = "photo"; value.photo.image = "/arte.jpg";
    expect(homeAppearanceSchema.safeParse(value).success).toBe(true);
  });
  it("exige os recursos do modelo ativo e o fallback do vídeo", () => {
    for (const model of ["photo", "carousel", "video", "split"] as const) expect(homeAppearanceSchema.safeParse({ ...defaultHomeAppearance(), model }).success).toBe(false);
    const value = defaultHomeAppearance(); value.model = "video"; value.video.src = "/video.mp4";
    expect(homeAppearanceSchema.safeParse(value).success).toBe(false);
  });
  it("recusa intervalos, quantidades e identificadores inválidos", () => {
    const value = defaultHomeAppearance(); value.carousel.interval = 0;
    expect(homeAppearanceSchema.safeParse(value).success).toBe(false);
    value.carousel.interval = 6;
    value.carousel.slides = Array.from({ length: 13 }, (_, i) => ({ ...emptyPhoto(), id: `${i}`, image: "/foto.jpg" }));
    expect(homeAppearanceSchema.safeParse(value).success).toBe(false);
    value.carousel.slides = [value.carousel.slides[0], value.carousel.slides[0]];
    expect(homeAppearanceSchema.safeParse(value).success).toBe(false);
  });
  it("exige os dois campos de cada botão", () => {
    const value = defaultHomeAppearance(); value.photo.buttons = [{ label: "Visitar", href: "" }];
    expect(homeAppearanceSchema.safeParse(value).success).toBe(false);
  });
});
describe("seções do Quem somos", () => {
  it("permite todos os componentes em todos os modelos", () => {
    const value = defaultAboutAppearance();
    value.sections = SECTION_KINDS.map((kind) => newAboutSection(kind, kind));
    for (const model of ["institutional", "family", "editorial", "journey", "leadership"] as const) expect(aboutAppearanceSchema.safeParse({ ...value, model }).success).toBe(true);
  });
  it("reorganiza sem mutar ou perder dados de seções ocultas", () => {
    const value = defaultAboutAppearance(); value.sections[0].visible = false;
    const result = moveItem(value.sections, 0, 1);
    expect(result[1]).toEqual(value.sections[0]);
    expect(result[1].visible).toBe(false);
    expect(value.sections[0].kind).toBe("history");
    expect(moveItem(value.sections, 0, -1)).toBe(value.sections);
    expect(moveItem(value.sections, -1, 1)).toBe(value.sections);
  });
  it("recusa seções duplicadas e tipos livres de conteúdo", () => {
    const value = defaultAboutAppearance(); value.sections.push(value.sections[0]);
    expect(aboutAppearanceSchema.safeParse(value).success).toBe(false);
    expect(aboutAppearanceSchema.safeParse({ ...defaultAboutAppearance(), sections: [{ kind: "html", html: "<script>" }] }).success).toBe(false);
  });
});
describe("mídias e links", () => {
  it.each(["javascript:alert(1)", "//evil.example/a", "https://evil.example/a.jpg", "/../segredo", "data:image/png;base64,a", "https://evil.blob.vercel-storage.com/a.jpg"]) ("recusa mídia %s", (url) => expect(appearanceMedia.safeParse(url).success).toBe(false));
  it.each(["", "/culto-images/foto.jpg", "https://store-123.public.blob.vercel-storage.com/foto.jpg"]) ("aceita mídia %s", (url) => expect(appearanceMedia.safeParse(url).success).toBe(true));
  it("limita links a HTTPS ou caminhos locais", () => {
    expect(appearanceLink.safeParse("/agenda?categoria=familia").success).toBe(true);
    expect(appearanceLink.safeParse("https://example.com").success).toBe(true);
    for (const url of ["javascript:alert(1)", "//example.com", "/\\example.com", "http://example.com"]) expect(appearanceLink.safeParse(url).success).toBe(false);
  });
  it("limita vídeos a 20 MB em MP4/WebM", () => {
    expect(videoUploadError("video/mp4", 20 * 1024 * 1024)).toBeNull();
    expect(videoUploadError("video/webm", 10)).toBeNull();
    expect(videoUploadError("video/mp4", 20 * 1024 * 1024 + 1)).toContain("20 MB");
    expect(videoUploadError("image/svg+xml", 10)).toContain("MP4");
    expect(videoUploadError("video/mp4", 0)).toContain("vazio");
  });
});
