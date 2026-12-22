import { z } from "zod";

const text = (max: number) => z.string().trim().max(max);
export const appearanceMedia = text(2048).refine((value) => {
  if (!value) return true;
  if (/^\/(?!\/)[^\\\s?#]+$/.test(value) && !value.includes("..")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && /^[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/.test(url.hostname)
      && !url.username && !url.password && !url.port;
  } catch { return false; }
}, "Use uma mídia enviada ao site.");
export const appearanceLink = text(2048).refine((value) => {
  if (!value) return true;
  if (/^\/(?!\/)[^\\\s]*$/.test(value)) return true;
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; }
  catch { return false; }
}, "Use um caminho do site ou um link HTTPS.");

const button = z.object({ label: text(80), href: appearanceLink }).refine(
  (value) => !!value.label === !!value.href,
  "Preencha o texto e o destino do botão, ou deixe ambos vazios."
);
const content = z.object({
  title: text(200), description: text(2000), buttons: z.array(button).max(2),
});
const photo = content.extend({
  image: appearanceMedia, mobileImage: appearanceMedia, alt: text(300),
  darken: z.number().min(0).max(90), position: z.enum(["left", "center", "right"]),
});
const slide = photo.extend({ id: text(80).min(1) });
export const homeAppearanceSchema = z.object({
  version: z.literal(1), model: z.enum(["classic", "photo", "carousel", "video", "split"]),
  photo,
  carousel: z.object({
    slides: z.array(slide).max(12), autoplay: z.boolean(), interval: z.number().int().min(3).max(30),
    arrows: z.boolean(), indicators: z.boolean(),
  }),
  video: content.extend({ src: appearanceMedia, poster: appearanceMedia, alt: text(300), darken: z.number().min(0).max(90), position: z.enum(["left", "center", "right"]) }),
  split: content.extend({ image: appearanceMedia, alt: text(300), imageSide: z.enum(["left", "right"]) }),
}).superRefine((value, ctx) => {
  const add = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });
  if (value.model === "photo" && !value.photo.image) add(["photo", "image"], "Escolha a foto principal.");
  if (value.model === "split" && !value.split.image) add(["split", "image"], "Escolha a fotografia.");
  if (value.model === "video") {
    if (!value.video.src) add(["video", "src"], "Envie o vídeo.");
    if (!value.video.poster) add(["video", "poster"], "Escolha a imagem de fallback.");
  }
  if (value.model === "carousel") {
    if (!value.carousel.slides.length) add(["carousel", "slides"], "Adicione pelo menos um banner.");
    value.carousel.slides.forEach((item, index) => {
      if (!item.image) add(["carousel", "slides", index, "image"], "Escolha a imagem do banner.");
    });
  }
  if (new Set(value.carousel.slides.map((s) => s.id)).size !== value.carousel.slides.length) add(["carousel", "slides"], "Há banners duplicados.");
});

export const SECTION_KINDS = ["history", "mission", "vision", "values", "beliefs", "leadership", "gallery", "video", "verse", "timeline", "legal"] as const;
export const SECTION_LABELS: Record<(typeof SECTION_KINDS)[number], string> = {
  history: "Nossa história", mission: "Nossa missão", vision: "Nossa visão", values: "Nossos valores",
  beliefs: "Nossa Confissão de Fé", leadership: "Quadro de pastores", gallery: "Galeria de fotografias", video: "Vídeo institucional",
  verse: "Versículo bíblico", timeline: "Linha do tempo", legal: "Dados institucionais",
};
const image = z.object({ id: text(80).min(1), src: appearanceMedia, alt: text(300) });
const person = z.object({
  id: text(80).min(1), name: text(120), role: text(120), bio: text(4000), image: appearanceMedia, pastor: z.boolean(),
});
const milestone = z.object({ id: text(80).min(1), year: text(20), title: text(200), description: text(4000), image: appearanceMedia });
const baseSection = z.object({ id: text(80).min(1), title: text(200), visible: z.boolean() });
export const aboutSectionSchema = z.discriminatedUnion("kind", [
  baseSection.extend({ kind: z.enum(["history", "mission", "vision", "values", "beliefs", "legal"]), text: text(10000), image: appearanceMedia, alt: text(300) }),
  baseSection.extend({ kind: z.literal("leadership"), text: text(10000), people: z.array(person).max(30), video: appearanceMedia }),
  baseSection.extend({ kind: z.literal("gallery"), images: z.array(image).max(20) }),
  baseSection.extend({ kind: z.literal("video"), src: appearanceMedia, poster: appearanceMedia }),
  baseSection.extend({ kind: z.literal("verse"), text: text(2000), reference: text(200) }),
  baseSection.extend({ kind: z.literal("timeline"), events: z.array(milestone).max(40) }),
]);
export const aboutAppearanceSchema = z.object({
  version: z.literal([1, 2, 3, 4, 5]), model: z.enum(["institutional", "family", "editorial", "journey", "leadership"]),
  eyebrow: text(100), title: text(200), introduction: text(4000), image: appearanceMedia, alt: text(300),
  sections: z.array(aboutSectionSchema).max(20),
}).superRefine((value, ctx) => {
  const unique = (ids: string[], path: (string | number)[]) => {
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", path, message: "Identificadores duplicados." });
  };
  unique(value.sections.map((s) => s.id), ["sections"]);
  value.sections.forEach((section, index) => {
    if (section.kind === "leadership") unique(section.people.map((p) => p.id), ["sections", index, "people"]);
    if (section.kind === "gallery") unique(section.images.map((p) => p.id), ["sections", index, "images"]);
    if (section.kind === "timeline") unique(section.events.map((p) => p.id), ["sections", index, "events"]);
  });
});

export type HomeAppearance = z.infer<typeof homeAppearanceSchema>;
export type AboutAppearance = z.infer<typeof aboutAppearanceSchema>;
export type AboutSection = z.infer<typeof aboutSectionSchema>;
export type HeroPhoto = HomeAppearance["photo"];
