"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActor, requireRole, audit } from "@/lib/auth-and-audit";
import {
  verifyAndRememberPanelAccess,
  isPanelVerified,
  isRateLimited,
  registerFailedAttempt,
  clearAttempts,
  setPanelVerified,
  generatePanelToken,
} from "@/lib/panel-gate";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export type PanelGateState = { error?: string } | undefined;

export async function verifyPanelAccess(_prev: PanelGateState, formData: FormData): Promise<PanelGateState> {
  const actor = await getActor();

  if (isRateLimited(actor.id)) {
    return { error: "Muitas tentativas. Espera um minuto e tenta de novo." };
  }

  const token = z.string().trim().min(1).max(72).safeParse(formData.get("token"));
  if (!token.success || !(await verifyAndRememberPanelAccess(actor.id, token.data))) {
    registerFailedAttempt(actor.id);
    return { error: "Token incorreto." };
  }

  clearAttempts(actor.id);
  return {};
}

export type RegenerateTokenState = { token?: string; error?: string } | undefined;

export async function regeneratePanelToken(): Promise<RegenerateTokenState> {
  const actor = await requireRole("ADMIN");
  if (!(await isPanelVerified(actor.id))) {
    return { error: "Recarregue a página e confirme o token de acesso antes de gerar outro." };
  }

  const token = generatePanelToken();
  const hash = await bcrypt.hash(token, 10);

  await prisma.$transaction(async (tx) => {
    await tx.siteSettings.update({
      where: { id: 1 },
      data: { panelAccessTokenHash: hash, panelAccessTokenSetAt: new Date() },
    });
    await audit(tx, actor, {
      action: "SETTINGS_CHANGE",
      entityType: "SITE_SETTINGS",
      entityId: "1",
      entityLabel: "Token de acesso ao painel",
      note: "Token regenerado — o anterior parou de funcionar.",
    });
  });

  await setPanelVerified(actor.id, hash);
  revalidatePath("/backstage/equipe");
  return { token };
}
