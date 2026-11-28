// Capas padrão dos cards de ministério (arquivos em public/ministerios). Uma
// capa enviada pelo painel (Ministry.coverPath) sempre tem prioridade.
//
// `position` é o object-position da foto: no card ela é cortada (mais ainda no
// tablet, com 3 colunas estreitas), então aponta pra onde estão os rostos e a
// ação principal de cada cena.

export type MinistryCover = { src: string; alt: string; position: string };

export const DEFAULT_MINISTRY_COVERS: Record<string, MinistryCover> = {
  kids: {
    src: "/ministerios/kids.jpg",
    alt: "Crianças cantando e tocando teclado no culto",
    position: "40% 35%",
  },
  jovens: {
    src: "/ministerios/jovens.jpg",
    alt: "Jovens cantando e batendo palmas no culto",
    position: "50% 30%",
  },
  estacionamento: {
    src: "/ministerios/estacionamento.jpg",
    alt: "Voluntário de colete orientando uma motorista no estacionamento",
    position: "30% 40%",
  },
  "gourmet-cozinha": {
    src: "/ministerios/gourmet-cozinha.jpg",
    alt: "Voluntários da cozinha servindo bolo de milho",
    position: "40% 40%",
  },
  profetico: {
    src: "/ministerios/profetico.jpg",
    alt: "Duas mulheres orando juntas no banco da igreja",
    position: "50% 40%",
  },
  programacao: {
    src: "/ministerios/programacao.jpg",
    alt: "Equipe nos bastidores organizando o culto com prancheta",
    position: "35% 40%",
  },
  louvor: {
    src: "/ministerios/louvor.jpg",
    alt: "Cantora louvando ao microfone no palco",
    position: "42% 35%",
  },
  casais: {
    src: "/ministerios/casais.jpg",
    alt: "Casais conversando e rindo durante um café",
    position: "50% 40%",
  },
};

/** Capa do card: a enviada pelo painel ou a padrão do ministério (pelo slug). */
export function ministryCover(ministry: { slug: string; coverPath: string | null }): MinistryCover | null {
  if (ministry.coverPath) return { src: ministry.coverPath, alt: "", position: "50% 50%" };
  return DEFAULT_MINISTRY_COVERS[ministry.slug] ?? null;
}
