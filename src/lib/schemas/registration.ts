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
  // Quem vem junto: cada um vira uma inscrição própria (nome + WhatsApp).
  // Erro vai pro campo certo: "companion2Name" = 2ª pessoa (a 1ª é quem inscreve).
  companions: z
    .array(
      z.object({
        name: z.string().trim().max(120, "Nome muito longo"),
        phone: z.string(),
        firstTime: z.boolean().nullable(),
      })
    )
    .default([]),
  })
  .superRefine((data, ctx) => {
    for (let i = 0; i < data.partySize - 1; i++) {
      const companion = data.companions[i];
      const n = i + 2;
      if ((companion?.name ?? "").length < 2) {
        ctx.addIssue({ code: "custom", path: [`companion${n}Name`], message: "Digite o nome dessa pessoa" });
      }
      if (!normalizePhone(companion?.phone ?? "")) {
        ctx.addIssue({
          code: "custom",
          path: [`companion${n}Phone`],
          message: "Confira o WhatsApp, com DDD. Sem celular? Use o seu.",
        });
      }
    }
  })
  .transform((data) => ({
    ...data,
    companions: data.companions.slice(0, data.partySize - 1).map((c) => ({
      name: c.name,
      phone: normalizePhone(c.phone) as string,
      firstTime: c.firstTime,
    })),
  }));

export type RegistrationInput = z.infer<typeof registrationSchema>;
