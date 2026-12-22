import { describe, expect, it } from "vitest";
import { aboutAppearanceSchema, appearanceLink, appearanceMedia, homeAppearanceSchema, SECTION_KINDS } from "@/lib/schemas/page-appearance";
import { defaultAboutAppearance, defaultHomeAppearance, emptyPhoto, moveItem, newAboutSection, readAboutAppearance, readHomeAppearance } from "@/lib/page-appearance";
import { videoUploadError } from "@/lib/appearance-upload";

describe("compatibilidade de aparência", () => {
  it("inclui a confissão, as fotos e os dois pastores com as respectivas funções", () => {
    expect(readHomeAppearance(null).model).toBe("classic");
    const about = readAboutAppearance(null);
    expect(about.model).toBe("institutional");
    expect(about.sections.map((s) => s.kind)).toEqual(["history", "vision", "gallery", "gallery", "timeline", "beliefs", "leadership", "legal"]);
    expect(about.sections.find((s) => s.kind === "gallery")?.images).toHaveLength(2);
    expect(about.sections.find((s) => s.kind === "beliefs")).toMatchObject({
      title: "Nossa Confissão de Fé", text: expect.stringMatching(/^Cremos no Deus Triúno[\s\S]+Vamos juntos, Família!$/),
    });
    expect(about.sections.every((s) => s.visible)).toBe(true);
    expect(about.sections.find((s) => s.kind === "leadership")?.people).toMatchObject([
      { name: "Wanderson Sodré", role: "Pastor sênior e presidente", image: "/pastores/wanderson-sodre.png", pastor: true },
      { name: "Wallace Azeredo", role: "Pastor", image: "/pastores/pastor_wallace.jpg", pastor: false },
    ]);
  });
  it("acrescenta as memórias uma única vez e mantém as edições e remoções da mídia", () => {
    const original = defaultAboutAppearance();
    original.sections = original.sections.filter((s) => s.kind !== "timeline" && s.kind !== "leadership");
    const updated = readAboutAppearance({ ...original, version: 4 });
    expect(updated.sections.some((s) => s.kind === "leadership")).toBe(false);
    const timeline = updated.sections.find((s) => s.kind === "timeline")!;
    expect(timeline.events.map((e) => e.year)).toEqual(["Setembro de 2023", "Outubro de 2023", "2025"]);
    expect(aboutAppearanceSchema.parse(updated)).toEqual(updated);
    timeline.events[0].title = "Novo título";
    timeline.events.pop();
    expect(readAboutAppearance(updated)).toEqual(updated);
    updated.sections = updated.sections.filter((s) => s.kind !== "timeline");
    expect(readAboutAppearance(updated)).toEqual(updated);
  });
  it("atualiza retrato e função de um perfil existente e respeita alterações posteriores da mídia", () => {
    const profile = { id: "123", name: "Pr. Wanderson Sodre", role: "Função da equipe", image: "/antes.jpg", bio: "Biografia", pastor: true };
    const about = readAboutAppearance({ ...defaultAboutAppearance(), version: 2, sections: [
      { ...newAboutSection("leadership", "pastores"), people: [profile] },
    ] });
    const board = about.sections.find((s) => s.kind === "leadership")!;
    expect(board.people).toMatchObject([
      { ...profile, role: "Pastor sênior e presidente", image: "/pastores/wanderson-sodre.png" },
      { name: "Wallace Azeredo", role: "Pastor" },
    ]);
    board.people[0].role = "Nova função";
    board.people[0].image = "/depois.jpg";
    expect(readAboutAppearance(about)).toEqual(about);
    board.people = [];
    expect(readAboutAppearance(about)).toEqual(about);
  });
  it("preserva a ordem, as biografias e as fotos da versão 3 sem duplicar pastores", () => {
    const people = [
      { id: "1", name: "Pastor Wallace Azeredo", bio: "Texto da equipe", role: "", image: "", pastor: false },
      { id: "2", name: "Wanderson Sodré", bio: "", role: "Pastor", image: "/nova-foto.jpg", pastor: false },
    ];
    const updated = readAboutAppearance({ ...defaultAboutAppearance(), version: 3, sections: [
      { ...newAboutSection("leadership", "pastores"), people },
    ] });
    expect(updated.sections[0]).toMatchObject({ people: [
      { ...people[0], role: "Pastor", image: "/pastores/pastor_wallace.jpg" },
      { ...people[1], role: "Pastor sênior e presidente", pastor: true },
    ] });
    expect(readAboutAppearance(updated)).toEqual(updated);
  });
  it("atualiza a versão anterior uma vez e mantém textos, seções ocultas e perfis da equipe", () => {
    const before = {
      ...defaultAboutAppearance(), version: 1, model: "family",
      sections: [
        { ...newAboutSection("history", "history"), text: "Nossa história editada", visible: false },
        { ...newAboutSection("beliefs", "beliefs"), title: "No que cremos", text: "Cremos nas Escrituras como Palavra de Deus, na graça de Jesus Cristo que transforma vidas, e no chamado de viver em comunidade, servindo uns aos outros com amor." },
        { ...newAboutSection("leadership", "original-leadership"), title: "Liderança", people: [
          { id: "1", name: "Nome de teste", role: "Presidente", pastor: true, bio: "", image: "/foto.jpg" },
        ] },
      ],
    };
    const updated = readAboutAppearance(before);
    expect(updated.version).toBe(5);
    expect(updated.model).toBe("family");
    expect(updated.sections[0]).toEqual(before.sections[0]);
    expect(updated.sections[1]).toMatchObject({ title: "Como tudo começou" });
    expect(updated.sections[2]).toMatchObject({ title: "A igreja hoje", images: [{ src: "/culto-images/fotoatualigreja.jpg" }] });
    expect(updated.sections[3]).toMatchObject({ title: "Nossa caminhada" });
    expect(updated.sections[4]).toMatchObject({ title: "Nossa Confissão de Fé", text: expect.stringContaining("Cristo é o nosso Alicerce.") });
    expect(updated.sections[5]).toMatchObject({ title: "Quadro de pastores", people: [
      { id: "1", name: "Nome de teste", role: "Presidente", pastor: true, image: "/foto.jpg" },
      { name: "Wanderson Sodré", image: "/pastores/wanderson-sodre.png" },
      { name: "Wallace Azeredo", image: "/pastores/pastor_wallace.jpg" },
    ] });
    updated.sections.splice(1, 1);
    expect(readAboutAppearance(updated)).toEqual(updated);
  });
  it("usa fallback seguro para configurações inválidas ou versões desconhecidas", () => {
    expect(readHomeAppearance({ version: 99 }).model).toBe("classic");
    expect(readAboutAppearance({ sections: "inválido" }).model).toBe("institutional");
  });
  it("não compartilha estado mutável entre configurações padrão", () => {
    const first = defaultAboutAppearance(); first.sections.pop();
    expect(defaultAboutAppearance().sections).toHaveLength(8);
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
