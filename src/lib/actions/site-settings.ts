"use server";

import { revalidatePath } from "next/cache";
import { getActor, isEditor, audit, diff } from "@/lib/auth-and-audit";
import { siteSettingsSchema } from "@/lib/schemas/site-settings";
import { DEFAULT_ACCENT } from "@/lib/theme";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { homeAppearanceSchema, aboutAppearanceSchema } from "@/lib/schemas/page-appearance";

export type SiteSettingsActionState =
  | { error?: string; fieldErrors?: Record<string, string>; redirectTo?: undefined }
  | { redirectTo: string; error?: undefined; fieldErrors?: undefined }
  | undefined;

function readForm(formData: FormData) {
  return {
    accentColor: String(formData.get("accentColor") ?? ""),
    colorStyle: String(formData.get("colorStyle") ?? ""),
    address: String(formData.get("address") ?? ""),
    mapsUrl: String(formData.get("mapsUrl") ?? ""),
    whatsapp: String(formData.get("whatsapp") ?? ""),
    pixKey: String(formData.get("pixKey") ?? ""),
    instagram: String(formData.get("instagram") ?? ""),
    secretaryEmail: String(formData.get("secretaryEmail") ?? ""),
    financeEmail: String(formData.get("financeEmail") ?? ""),
    adminEmail: String(formData.get("adminEmail") ?? ""),
    heroImagePath: String(formData.get("heroImagePath") ?? ""),
    aboutImagePath: String(formData.get("aboutImagePath") ?? ""),
  };
}

export async function updateSiteSettings(
  intent: "apply" | "reset",
  _prev: SiteSettingsActionState,
  formData: FormData
): Promise<SiteSettingsActionState> {
  const actor = await getActor();
  if (!isEditor(actor)) return { error: "Só a mídia/admin altera a aparência do site." };

  const raw = readForm(formData);
  const parsed = siteSettingsSchema.safeParse({
    ...raw,
    accentColor: intent === "reset" ? DEFAULT_ACCENT : raw.accentColor,
  });
  if (!parsed.success) return { error: "Confira os campos.", fieldErrors: flatten(parsed.error) };
  const data = parsed.data;
  // Ausência dos campos mantém compatibilidade com formulários anteriores.
  const appearances: { homeAppearance?: Prisma.InputJsonValue; aboutAppearance?: Prisma.InputJsonValue } = {};
  for (const [key, schema] of [["homeAppearance", homeAppearanceSchema], ["aboutAppearance", aboutAppearanceSchema]] as const) {
    const value = formData.get(key);
    if (value === null) continue;
    let json: unknown;
    try {
      if (typeof value !== "string" || value.length > 500_000) throw new Error();
      json = JSON.parse(value);
    } catch { return { error: "Configuração inválida. Confira os conteúdos da página.", fieldErrors: { [key]: "Não foi possível ler a configuração." } }; }
    const result = schema.safeParse(json);
    if (!result.success) return { error: "Confira os conteúdos da página.", fieldErrors: { [key]: [...new Set(result.error.issues.map((issue) => issue.message))].join(" · ") } };
    appearances[key] = result.data as Prisma.InputJsonValue;
  }

  await prisma.$transaction(async (tx) => {
    const before = await tx.siteSettings.findUniqueOrThrow({ where: { id: 1 } });
    const after = await tx.siteSettings.update({
      where: { id: 1 },
      data: {
        ...appearances,
        accentColor: data.accentColor,
        colorStyle: data.colorStyle,
        address: data.address || null,
        mapsUrl: data.mapsUrl || null,
        whatsapp: data.whatsapp || null,
        pixKey: data.pixKey || null,
        instagram: data.instagram || null,
        secretaryEmail: data.secretaryEmail?.toLowerCase() || null,
        financeEmail: data.financeEmail?.toLowerCase() || null,
        adminEmail: data.adminEmail?.toLowerCase() || null,
        heroImagePath: data.heroImagePath || null,
        aboutImagePath: data.aboutImagePath || null,
        updatedBy: { connect: { id: actor.id } },
      },
    });
    await audit(tx, actor, {
      action: "SETTINGS_CHANGE",
      entityType: "SITE_SETTINGS",
      entityId: "1",
      entityLabel: "Aparência do site",
      changes: diff(before, after) as Prisma.InputJsonValue,
    });
  });

  revalidatePath("/", "layout");
  revalidatePath("/backstage/aparencia");
  return { redirectTo: `/backstage/aparencia?saved=${intent === "reset" ? "reset" : "settings"}` };
}

function flatten(error: { issues: { path: PropertyKey[]; message: string }[] }) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
