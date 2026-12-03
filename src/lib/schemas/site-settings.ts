import { z } from "zod";
import { COLOR_STYLE_KEYS, HEX_RE } from "@/lib/theme";

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));
const optionalEmail = z.string().trim().max(120).email("E-mail inválido").optional().or(z.literal(""));
const optionalUrl = (max: number) =>
  z.string().trim().max(max).url("Link inválido").optional().or(z.literal(""));

export const siteSettingsSchema = z.object({
  accentColor: z.string().trim().regex(HEX_RE, "Cor inválida"),
  colorStyle: z.enum(COLOR_STYLE_KEYS, "Escolha um estilo de cores"),
  address: optionalText(200),
  mapsUrl: optionalUrl(500),
  whatsapp: optionalText(30),
  pixKey: optionalText(140),
  instagram: optionalUrl(200),
  secretaryEmail: optionalEmail,
  financeEmail: optionalEmail,
  adminEmail: optionalEmail,
  // Vem do upload (URL do Vercel Blob); vazio = foto padrão.
  heroImagePath: optionalUrl(2048),
  aboutImagePath: optionalUrl(2048),
});

export type SiteSettingsFormValues = z.infer<typeof siteSettingsSchema>;
