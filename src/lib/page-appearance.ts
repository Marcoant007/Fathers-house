import { CHURCH_LEGAL_INFO, SITE_CITY, SITE_NAME } from "@/lib/site-config";
import { aboutAppearanceSchema, homeAppearanceSchema, SECTION_LABELS, type AboutAppearance, type AboutSection, type HomeAppearance, type HeroPhoto } from "@/lib/schemas/page-appearance";

export const HOME_MODELS = [
  { key: "classic", label: "Clássico (atual)", description: "Texto, fotografia e próximo culto. A apresentação original." },
  { key: "photo", label: "Foto única", description: "Fotografia em toda a área, com conteúdo opcional." },
  { key: "carousel", label: "Carrossel de banners", description: "Campanhas e programações em slides navegáveis." },
  { key: "video", label: "Vídeo de fundo", description: "Movimento discreto, com imagem alternativa no celular." },
  { key: "split", label: "Imagem e texto dividido", description: "Composição editorial com fotografia e fundo da paleta." },
] as const;
export const ABOUT_MODELS = [
  { key: "institutional", label: "Institucional (atual)", description: "Títulos e textos na grade original." },
  { key: "family", label: "Nossa família", description: "Foto principal ampla e cards de missão, visão e valores." },
  { key: "editorial", label: "Editorial", description: "Imagens e textos alternados, com espaços generosos." },
  { key: "journey", label: "Nossa trajetória", description: "Apresentação com destaque para os acontecimentos da igreja." },
  { key: "leadership", label: "Nossa liderança", description: "Retratos, mensagem pastoral e apresentação da equipe." },
] as const;

export function emptyPhoto(): HeroPhoto {
  return { image: "", mobileImage: "", alt: "", title: "", description: "", buttons: [], darken: 30, position: "left" };
}
export function defaultHomeAppearance(): HomeAppearance {
  return {
    version: 1, model: "classic", photo: emptyPhoto(),
    carousel: { slides: [], autoplay: false, interval: 6, arrows: true, indicators: true },
    video: { src: "", poster: "", alt: "", title: "", description: "", buttons: [], darken: 30, position: "left" },
    split: { image: "", alt: "", title: "", description: "", buttons: [], imageSide: "right" },
  };
}
export function newAboutSection(kind: AboutSection["kind"], id: string): AboutSection {
  const base = { id, kind, title: SECTION_LABELS[kind], visible: true };
  switch (kind) {
    case "leadership": return { ...base, kind, text: "", people: [], video: "" };
    case "gallery": return { ...base, kind, images: [] };
    case "video": return { ...base, kind, src: "", poster: "" };
    case "verse": return { ...base, kind, text: "", reference: "" };
    case "timeline": return { ...base, kind, events: [] };
    default: return { ...base, kind, text: "", image: "", alt: "" };
  }
}
export function defaultAboutAppearance(): AboutAppearance {
  const texts = {
    history: `${SITE_NAME} nasceu do desejo de construir uma comunidade onde cada pessoa encontra acolhimento, propósito e um lugar para crescer na fé — uma casa firme, de portas abertas, para toda família de ${SITE_CITY} e região.`,
    vision: "Ser uma igreja que forma famílias sólidas na fé, servindo a comunidade ao redor com amor prático e levando esperança a cada geração.",
    beliefs: "Cremos nas Escrituras como Palavra de Deus, na graça de Jesus Cristo que transforma vidas, e no chamado de viver em comunidade, servindo uns aos outros com amor.",
    leadership: "Nossos pastores e líderes de ministério caminham junto com a igreja, cuidando de cada pessoa e conduzindo a comunidade com integridade e cuidado.",
    legal: `Razão social: ${CHURCH_LEGAL_INFO.legalName}\nCNPJ: ${CHURCH_LEGAL_INFO.cnpj}\nNatureza jurídica: ${CHURCH_LEGAL_INFO.legalNature}\nData de abertura no CNPJ: ${CHURCH_LEGAL_INFO.registrationDate}`,
  };
  return {
    version: 1, model: "institutional", eyebrow: "Quem somos", title: "Uma família construída sobre a Rocha.", introduction: "", image: "", alt: "",
    sections: (Object.keys(texts) as (keyof typeof texts)[]).map((kind) => ({ ...newAboutSection(kind, `original-${kind}`), text: texts[kind] })),
  };
}
// Instalações antigas (SQL NULL) continuam usando exatamente os modelos originais.
export function readHomeAppearance(value: unknown): HomeAppearance {
  const parsed = homeAppearanceSchema.safeParse(value);
  return parsed.success ? parsed.data : defaultHomeAppearance();
}
export function readAboutAppearance(value: unknown): AboutAppearance {
  const parsed = aboutAppearanceSchema.safeParse(value);
  return parsed.success ? parsed.data : defaultAboutAppearance();
}
export function moveItem<T>(items: T[], from: number, direction: -1 | 1): T[] {
  const to = from + direction;
  if (from < 0 || from >= items.length || to < 0 || to >= items.length) return items;
  const result = [...items];
  [result[from], result[to]] = [result[to], result[from]];
  return result;
}
