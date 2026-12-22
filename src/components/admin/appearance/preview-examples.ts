import { defaultHomeAppearance, newAboutSection } from "@/lib/page-appearance";
import type { AboutAppearance, AboutSection, HomeAppearance } from "@/lib/schemas/page-appearance";

// Exclusivo do painel: estes dados nunca entram no formulário ou nas actions.
export const EXAMPLE_MEDIA = {
  worship: "/ministerios/louvor.jpg",
  community: "/ministerios/casais.jpg",
  portrait: "/culto-images/pastor.jpg",
  secondPortrait: "/culto-images/pastor.jpg",
  video: "/appearance-examples/community.webm",
} as const;

export function homeExample(model: HomeAppearance["model"]): HomeAppearance {
  const config = defaultHomeAppearance();
  const buttons = [{ label: "Conheça a igreja", href: "/quem-somos" }, { label: "Veja a programação", href: "/agenda" }];
  config.model = model;
  config.photo = {
    ...config.photo, image: EXAMPLE_MEDIA.worship, mobileImage: EXAMPLE_MEDIA.worship,
    alt: "Fotografia ilustrativa de um momento de louvor", title: "Sua mensagem em primeiro plano.",
    description: "Uma fotografia marcante, uma mensagem de boas-vindas e espaço para convidar as pessoas a conhecer a igreja.",
    buttons, darken: 15,
  };
  config.carousel = {
    autoplay: true, interval: 5, arrows: true, indicators: true,
    slides: [
      { ...config.photo, id: "example-banner-1", title: "Um encontro para destacar.", description: "Este banner mostra como divulgar uma programação com fotografia, título e um convite.", buttons: [buttons[1]] },
      { ...config.photo, id: "example-banner-2", image: EXAMPLE_MEDIA.community, mobileImage: EXAMPLE_MEDIA.community, title: "Sua campanha ganha espaço.", description: "Cada slide pode ter sua própria imagem, mensagem e destino.", position: "right" },
      { ...config.photo, id: "example-banner-3", image: EXAMPLE_MEDIA.community, title: "", description: "", buttons: [], darken: 0, alt: "Exemplo de banner somente com imagem, sem texto sobreposto" },
    ],
  };
  config.video = {
    ...config.video, src: EXAMPLE_MEDIA.video, poster: EXAMPLE_MEDIA.worship,
    alt: "Imagem ilustrativa de louvor", title: "Movimento para contar sua história.",
    description: "Simulação com fotografias: veja como um vídeo pode criar uma abertura acolhedora para o site.",
    buttons, darken: 10,
  };
  config.split = {
    image: EXAMPLE_MEDIA.community, alt: "Fotografia ilustrativa de pessoas reunidas", imageSide: "left",
    title: "Uma imagem. Um convite para pertencer.",
    description: "Aqui entra a apresentação da igreja. O texto ganha espaço ao lado da fotografia, com o fundo acompanhando a paleta escolhida.", buttons,
  };
  return config;
}

function textSection(kind: "history" | "mission" | "vision" | "values" | "beliefs", text: string, image = ""): Extract<AboutSection, { image: string }> {
  return { ...newAboutSection(kind, `example-${kind}`), kind, text, image, alt: image ? "Fotografia ilustrativa para a seção" : "" };
}
const history = () => textSection("history", "Este espaço é dedicado à história da igreja: como tudo começou, os encontros que marcaram a comunidade e o que faz parte dessa caminhada.", EXAMPLE_MEDIA.community);
const mission = () => textSection("mission", "Descreva aqui o propósito que orienta a igreja e sua forma de servir.");
const vision = () => textSection("vision", "Apresente a visão da comunidade e a direção para os próximos passos.");
const values = () => textSection("values", "Conte quais valores estão presentes no cuidado com as pessoas e na vida em comunidade.");

export function aboutExample(model: AboutAppearance["model"]): AboutAppearance {
  const config: AboutAppearance = {
    version: 1, model, eyebrow: "Exemplo de apresentação", title: "Uma história contada por pessoas.",
    introduction: "Uma abertura para apresentar a igreja com palavras, fotografias e o jeito de acolher da comunidade. Os textos deste exemplo são apenas uma referência de composição.",
    image: EXAMPLE_MEDIA.community, alt: "Fotografia ilustrativa de convivência", sections: [],
  };
  switch (model) {
    case "institutional":
      config.title = "Uma apresentação clara da igreja.";
      config.sections = [
        { ...history(), image: "" }, vision(),
        textSection("beliefs", "Apresente aqui as crenças da igreja, com um texto revisado pela equipe."),
        { ...newAboutSection("leadership", "example-leadership"), kind: "leadership", text: "Um espaço para apresentar os pastores e as pessoas que cuidam da comunidade.", people: [], video: "" },
      ];
      break;
    case "family":
      config.title = "Aqui começa o sentimento de pertencer.";
      config.sections = [mission(), vision(), values(), history(), {
        id: "example-gallery", kind: "gallery", title: "Momentos em comunidade", visible: true,
        images: [{ id: "example-photo-1", src: EXAMPLE_MEDIA.worship, alt: "Exemplo de fotografia de louvor" }, { id: "example-photo-2", src: EXAMPLE_MEDIA.community, alt: "Exemplo de fotografia de convivência" }],
      }];
      break;
    case "editorial":
      config.image = EXAMPLE_MEDIA.worship;
      config.sections = [history(), { ...mission(), image: EXAMPLE_MEDIA.worship, alt: "Exemplo de fotografia de louvor" }, { ...vision(), image: EXAMPLE_MEDIA.community, alt: "Exemplo de fotografia de convivência" }];
      break;
    case "journey":
      config.title = "Cada capítulo merece ser lembrado.";
      config.sections = [{
        id: "example-timeline", kind: "timeline", title: "Nossa trajetória", visible: true,
        events: [
          { id: "example-milestone-1", year: "Ano", title: "O primeiro capítulo", image: EXAMPLE_MEDIA.community, description: "Cadastre o ano e conte aqui como essa caminhada começou. Esta é uma descrição de exemplo." },
          { id: "example-milestone-2", year: "Ano", title: "Um momento especial", image: EXAMPLE_MEDIA.worship, description: "Mostre um acontecimento importante com uma fotografia e um breve relato da equipe." },
          { id: "example-milestone-3", year: "Ano", title: "Os próximos passos", image: EXAMPLE_MEDIA.community, description: "Organize os acontecimentos na ordem que melhor conta a história da igreja." },
        ],
      }];
      break;
    case "leadership":
      config.title = "Pessoas que caminham com a comunidade.";
      config.image = EXAMPLE_MEDIA.portrait;
      config.alt = "Fotografia ilustrativa de um orador";
      config.sections = [{
        id: "example-leadership", kind: "leadership", title: "Uma mensagem de acolhimento", visible: true,
        text: "Este espaço pode receber uma mensagem pastoral para quem está conhecendo a igreja. As fotografias abaixo ilustram a composição; nomes, funções e biografias devem ser preenchidos pela equipe.",
        video: "", people: [
          { id: "example-pastor", name: "Nome do pastor ou pastora", role: "Função na igreja", bio: "Aqui entra uma breve apresentação da pessoa, sua caminhada e sua mensagem para a comunidade.", image: EXAMPLE_MEDIA.portrait, pastor: true },
          { id: "example-leader", name: "Nome da liderança", role: "Área de atuação", bio: "Um breve texto para apresentar quem serve e como participa da vida da igreja.", image: EXAMPLE_MEDIA.secondPortrait, pastor: false },
        ],
      }, { id: "example-video", kind: "video", title: "Vídeo de apresentação", visible: true, src: EXAMPLE_MEDIA.video, poster: EXAMPLE_MEDIA.worship }];
      break;
  }
  return config;
}

export function homeHasPreviewContent(config: HomeAppearance): boolean {
  const hasText = (value: HomeAppearance["photo"] | HomeAppearance["video"] | HomeAppearance["split"]) => !!(value.title || value.description || value.buttons.some((b) => b.label || b.href));
  switch (config.model) {
    case "classic": return true;
    case "photo": return !!config.photo.image || hasText(config.photo);
    case "carousel": return config.carousel.slides.length > 0;
    case "video": return !!(config.video.src || config.video.poster) || hasText(config.video);
    case "split": return !!config.split.image || hasText(config.split);
  }
}
export function aboutHasPreviewContent(config: AboutAppearance): boolean {
  if (config.model === "institutional" || config.image || config.introduction || config.title !== "Uma família construída sobre a Rocha.") return true;
  return config.sections.some((section) => {
    if (!section.visible) return false;
    if (section.kind === "leadership" && (section.people.length > 0 || !!section.video)) return true;
    if (config.model === "journey") return section.kind === "timeline" && section.events.length > 0;
    if (config.model === "leadership") return false;
    if (config.model === "family") return section.kind === "gallery" && section.images.some((i) => i.src) || (section.kind === "mission" || section.kind === "values") && !!section.text;
    return "image" in section && !!section.image;
  });
}

export type ExampleRequest = { page: "home"; model: HomeAppearance["model"]; id: number } | { page: "about"; model: AboutAppearance["model"]; id: number };
