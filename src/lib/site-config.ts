/**
 * Identidade do site — o único lugar que precisa mudar pra adaptar este
 * boilerplate pra outra igreja/projeto. Nada de nome/marca deve ficar
 * hardcoded em componentes: importe daqui.
 */
export const SITE_NAME = "Família Alicerce";

/** Pergunta "primeira vez" das inscrições: vale pra culto, corrida, conferência… (não fala "igreja" nem "culto"). */
export const FIRST_TIME_QUESTION = `É a primeira vez que você participa de algo da ${SITE_NAME}?`;
export const SITE_SLUG = "familia-alicerce";
export const SITE_TAGLINE = "Uma casa firme, de portas abertas.";
export const SITE_DESCRIPTION = `${SITE_TAGLINE} Igreja Família Alicerce, em Vitória (ES): cultos, agenda, avisos e ministérios.`;
export const SITE_CITY = "Vitória";

export const GOOGLE_TAG_ID = "GTM-MW7Q2KVK";
export const GOOGLE_ANALYTICS_ID = "G-HDQC91GPEC";

export const DEVELOPER_CREDIT = {
  name: "Marco Antônio",
  url: "https://marcoantdev.vercel.app/",
} as const;

/** Dados institucionais do comprovante de inscrição fornecido pela igreja. */
export const CHURCH_LEGAL_INFO = {
  legalName: "FAMILIA ALICERCE",
  cnpj: "65.117.278/0001-99",
  registrationDate: "12/02/2026",
  legalNature: "Organização Religiosa",
} as const;

/** Fotos da Home quando ninguém escolheu outra em Aparência. */
export const DEFAULT_HERO_IMAGE = "/ministerios/louvor.jpg";
export const DEFAULT_ABOUT_IMAGE = "/culto-images/fotoatualigreja.jpg";

export const WANDERSON_PROFILE = {
  id: "wanderson-sodre", name: "Wanderson Sodré", role: "Pastor sênior e presidente",
  image: "/pastores/wanderson-sodre.png", bio: "", pastor: true,
} as const;

export const WALLACE_PROFILE = {
  id: "wallace-azeredo", name: "Wallace Azeredo", role: "Pastor",
  image: "/pastores/pastor_wallace.jpg", bio: "", pastor: false,
} as const;
