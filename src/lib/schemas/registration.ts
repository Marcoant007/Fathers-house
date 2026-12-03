import { z } from "zod";
import { normalizePhone } from "@/lib/registration-rules";

/** Formulário público de inscrição (FA-29). Os extras só valem se o evento pedir. */
export const registrationSchema = z
  .object({
  name: z.string().trim().min(2, "Digite seu nome").max(120, "Nome muito longo"),
  phone: z
    .string()
    .transform((v, ctx) => {
      const phone = normalizePhone(v);
      if (!phone) {
        ctx.addIssue({ code: "custom", message: "Confira o WhatsApp, com DDD. Ex.: (27) 99999-0000" });
        return z.NEVER;
      }
      return phone;
    }),
  partySize: z.coerce
    .number({ error: "Quantas pessoas?" })
    .int()
    .min(1, "Pelo menos 1")
    .max(20, "Pra mais de 20 pessoas, fale com a gente no WhatsApp"),
  firstTime: z.enum(["sim", "nao", ""]).transform((v) => (v === "" ? null : v === "sim")),
  consent: z.literal("on", { error: "Precisamos da sua autorização pra guardar a inscrição" }),
  source: z.enum(["site", "qr"]).catch("site"),
  // Quem vem junto: um nome por acompanhante (partySize - 1). Erro vai pro
  // campo certo: "companion2" = 2ª pessoa (a 1ª é quem está se inscrevendo).
  companions: z.array(z.string().trim().max(120, "Nome muito longo")).default([]),
  })
  .superRefine((data, ctx) => {
    for (let i = 0; i < data.partySize - 1; i++) {
      if ((data.companions[i] ?? "").length < 2) {
        ctx.addIssue({ code: "custom", path: [`companion${i + 2}`], message: "Digite o nome dessa pessoa" });
      }
    }
  })
  .transform((data) => ({ ...data, companions: data.companions.slice(0, data.partySize - 1) }));

export type RegistrationInput = z.infer<typeof registrationSchema>;
