import { CHURCH_LEGAL_INFO, DEFAULT_ABOUT_IMAGE, SITE_CITY, SITE_NAME, WALLACE_PROFILE, WANDERSON_PROFILE } from "@/lib/site-config";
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
const previousBeliefs = "Cremos nas Escrituras como Palavra de Deus, na graça de Jesus Cristo que transforma vidas, e no chamado de viver em comunidade, servindo uns aos outros com amor.";
const confession = `Cremos no Deus Triúno: Pai, Filho e Espírito Santo. Na Bíblia como Palavra de Deus e em Jesus Cristo como nosso único Senhor, Salvador e fundamento da fé.

Cremos na salvação pela graça, mediante a fé, na atuação do Espírito Santo e no poder transformador da presença de Deus.

Somos uma família comprometida com o Evangelho, o discipulado, a comunhão, a santidade, a generosidade e uma liderança saudável e servidora.

Vivemos para anunciar o Reino de Deus e aguardamos com esperança a gloriosa volta de Jesus Cristo.

Cristo é o nosso Alicerce. Sua presença é a nossa prioridade. Sua volta é a nossa esperança.

Vamos juntos, Família!`;

export const BEGINNINGS_PHOTOS = [
  { id: "familia", src: "/culto-images/19133402-4c40-4070-9c55-f018a8e3b7f0.jpeg", alt: "Adultos e crianças reunidos para uma foto nos primeiros encontros da Família Alicerce.", ratio: 1600 / 1200 },
  { id: "culto", src: "/culto-images/224b2c0a-609a-4444-b186-18e72712b5fe.jpeg", alt: "A igreja em pé durante o louvor em um dos primeiros cultos.", ratio: 1280 / 575 },
] as const;

function beginnings(): AboutSection {
  return {
    kind: "gallery", id: "original-beginnings", title: "Como tudo começou", visible: true,
    images: BEGINNINGS_PHOTOS.map(({ id, src, alt }) => ({ id, src, alt })),
  };
}

function churchToday(): AboutSection {
  return {
    kind: "gallery", id: "church-today", title: "A igreja hoje", visible: true,
    images: [{ id: "hoje", src: DEFAULT_ABOUT_IMAGE, alt: "Crianças e adultos no palco durante a apresentação de Natal da Família Alicerce." }],
  };
}

export const WORSHIP_PHOTO_2025 = "/culto-images/um%20ano%20atras.webp";

function churchMemories(): AboutSection {
  return {
    kind: "timeline", id: "church-memories", title: "Nossa caminhada", visible: true,
    events: [
      { id: "louvor-2023", year: "Setembro de 2023", title: "Louvor em comunidade", image: "/culto-images/3%20anos%20atras.webp", description: "" },
      { id: "kids-2023", year: "Outubro de 2023", title: "Momento Kids", image: "/culto-images/3%20anos%20culto%20kids.webp", description: "" },
      { id: "culto-2025", year: "2025", title: "Culto em família", image: WORSHIP_PHOTO_2025, description: "" },
    ],
  };
}

function textSection(kind: "history" | "vision" | "beliefs" | "legal", text: string): AboutSection {
  const section = newAboutSection(kind, `original-${kind}`);
  if ("text" in section) section.text = text;
  return section;
}

function defaultLeadership(): AboutSection {
  return {
    id: "original-leadership", kind: "leadership", title: SECTION_LABELS.leadership, visible: true,
    text: "Nossos pastores e líderes de ministério caminham junto com a igreja, cuidando de cada pessoa e conduzindo a comunidade com integridade e cuidado.",
    people: [{ ...WANDERSON_PROFILE }, { ...WALLACE_PROFILE }], video: "",
  };
}

export function defaultAboutAppearance(): AboutAppearance {
  return {
    version: 5, model: "institutional", eyebrow: "Quem somos", title: "Uma família construída sobre a Rocha.", introduction: "", image: "", alt: "",
    sections: [
      textSection("history", `${SITE_NAME} nasceu do desejo de construir uma comunidade onde cada pessoa encontra acolhimento, propósito e um lugar para crescer na fé — uma casa firme, de portas abertas, para toda família de ${SITE_CITY} e região.`),
      textSection("vision", "Ser uma igreja que forma famílias sólidas na fé, servindo a comunidade ao redor com amor prático e levando esperança a cada geração."),
      beginnings(),
      churchToday(),
      churchMemories(),
      textSection("beliefs", confession),
      defaultLeadership(),
      textSection("legal", `Razão social: ${CHURCH_LEGAL_INFO.legalName}\nCNPJ: ${CHURCH_LEGAL_INFO.cnpj}\nNatureza jurídica: ${CHURCH_LEGAL_INFO.legalNature}\nData de abertura no CNPJ: ${CHURCH_LEGAL_INFO.registrationDate}`),
    ],
  };
}
export function readHomeAppearance(value: unknown): HomeAppearance {
  const parsed = homeAppearanceSchema.safeParse(value);
  return parsed.success ? parsed.data : defaultHomeAppearance();
}
export function readAboutAppearance(value: unknown): AboutAppearance {
  const parsed = aboutAppearanceSchema.safeParse(value);
  if (!parsed.success) return defaultAboutAppearance();
  const about = parsed.data;
  if (about.version === 5) return about;
  if (about.version === 1) upgradeOriginalSections(about.sections);
  if (about.version < 4) upgradeLeadershipAndPhoto(about);
  const sections = about.sections;
  if (sections.length < 20 && !sections.some((section) => section.id === "church-memories")) {
    const index = sections.findIndex((section) => section.id === "church-today");
    const beliefs = sections.findIndex((section) => section.kind === "beliefs");
    const position = index >= 0 ? index + 1 : beliefs >= 0 ? beliefs : sections.length;
    sections.splice(position, 0, churchMemories());
  }
  return { ...about, version: 5 };
}

function upgradeLeadershipAndPhoto(about: AboutAppearance) {
  // A partir da versão 4, a mídia pode editar a função, trocar a foto ou remover o perfil.
  const boards = about.sections.filter((section) => section.kind === "leadership");
  const board = boards.find((section) => section.visible) ?? boards[0];
  if (!board && about.sections.length < 20 && !about.sections.some((s) => s.id === "original-leadership")) {
    const legal = about.sections.findIndex((s) => s.kind === "legal");
    about.sections.splice(legal < 0 ? about.sections.length : legal, 0, defaultLeadership());
  } else if (board) {
    const people = boards.flatMap((section) => section.people);
    for (const profile of [WANDERSON_PROFILE, WALLACE_PROFILE]) {
      const existing = people.find((person) => {
        const name = person.name.replace(/^(?:pr\.?|pastor)\s+/i, "").replace(/\s+/g, " ");
        return person.id === profile.id || name.localeCompare(profile.name, "pt-BR", { sensitivity: "base" }) === 0;
      });
      if (existing) {
        existing.role = profile.role;
        existing.pastor = profile.pastor;
        if (!existing.image || (profile === WANDERSON_PROFILE && about.version < 3)) existing.image = profile.image;
      } else if (board.people.length < 30) {
        board.people.push({ ...profile });
      }
    }
  }
  const hasCurrentPhoto = about.sections.some((s) => s.id === "church-today" ||
    (s.kind === "gallery" && s.images.some((photo) => photo.src === DEFAULT_ABOUT_IMAGE)));
  if (!hasCurrentPhoto && about.sections.length < 20) {
    const firstPhotos = about.sections.findIndex((s) => s.id === "original-beginnings");
    const history = firstPhotos >= 0 ? firstPhotos : about.sections.findIndex((s) => s.kind === "history");
    about.sections.splice(history < 0 ? about.sections.length : history + 1, 0, churchToday());
  }
}

function upgradeOriginalSections(sections: AboutSection[]) {
  // O Zod devolve uma cópia. Atualiza só os padrões antigos e respeita edições da equipe.
  for (const section of sections) {
    if (section.kind === "beliefs" && section.text === previousBeliefs) {
      section.text = confession;
      if (section.title === "No que cremos") section.title = SECTION_LABELS.beliefs;
    }
    if (section.kind === "leadership" && section.title === "Liderança") section.title = SECTION_LABELS.leadership;
  }
  const insertBefore = (kind: AboutSection["kind"], addition: AboutSection) => {
    if (sections.length >= 20 || sections.some((s) => s.id === addition.id)) return;
    const index = sections.findIndex((s) => s.kind === kind);
    sections.splice(index < 0 ? sections.length : index, 0, addition);
  };
  if (!sections.some((s) => s.kind === "beliefs" && s.text.replace(/\s+/g, " ") === confession.replace(/\s+/g, " "))) {
    insertBefore("leadership", { ...textSection("beliefs", confession), id: "faith-confession" });
  }
  if (!sections.some((s) => s.kind === "gallery" && s.images.some((photo) => BEGINNINGS_PHOTOS.some((p) => p.src === photo.src)))) {
    insertBefore("beliefs", beginnings());
  }
}
export function moveItem<T>(items: T[], from: number, direction: -1 | 1): T[] {
  const to = from + direction;
  if (from < 0 || from >= items.length || to < 0 || to >= items.length) return items;
  const result = [...items];
  [result[from], result[to]] = [result[to], result[from]];
  return result;
}
