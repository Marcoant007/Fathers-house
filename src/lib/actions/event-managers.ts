"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { audit, canChooseEventManagers, getActor } from "@/lib/auth-and-audit";

export type EventManagerState = { error?: string; ok?: boolean } | undefined;

async function loadEvent(eventId: string) {
  const actor = await getActor();
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, title: true, ministryId: true },
  });
  if (!event || !canChooseEventManagers(actor, event)) throw new Error("Sem permissão.");
  return { actor, event };
}

function refresh(eventId: string) {
  revalidatePath(`/backstage/inscricoes/${eventId}`);
  revalidatePath("/backstage/equipe");
  revalidatePath("/backstage", "layout"); // menu de quem ganhou/perdeu o acesso
}

/** "Quem cuida das inscrições": dá a uma pessoa da Equipe acesso só às inscrições deste evento. */
export async function addEventManager(
  eventId: string,
  _prev: EventManagerState,
  formData: FormData
): Promise<EventManagerState> {
  const { actor, event } = await loadEvent(eventId);
  const staffMemberId = String(formData.get("staffMemberId") ?? "");
  const person = staffMemberId
    ? await prisma.staffMember.findUnique({ where: { id: staffMemberId }, select: { id: true, name: true, active: true } })
    : null;
  if (!person || !person.active) return { error: "Escolha uma pessoa da lista." };

  await prisma.$transaction(async (tx) => {
    const existing = await tx.eventManager.findUnique({
      where: { eventId_staffMemberId: { eventId, staffMemberId: person.id } },
    });
    if (existing) return;
    await tx.eventManager.create({ data: { eventId, staffMemberId: person.id, grantedById: actor.id } });
    await audit(tx, actor, {
      action: "ROLE_GRANT",
      entityType: "EVENT",
      entityId: event.id,
      entityLabel: event.title,
      note: `Agora cuida das inscrições: ${person.name}`,
    });
  });
  refresh(eventId);
  return { ok: true };
}

export async function removeEventManager(eventId: string, staffMemberId: string) {
  const { actor, event } = await loadEvent(eventId);
  await prisma.$transaction(async (tx) => {
    const existing = await tx.eventManager.findUnique({
      where: { eventId_staffMemberId: { eventId, staffMemberId } },
      include: { staffMember: { select: { name: true } } },
    });
    if (!existing) return;
    await tx.eventManager.delete({ where: { eventId_staffMemberId: { eventId, staffMemberId } } });
    await audit(tx, actor, {
      action: "ROLE_REVOKE",
      entityType: "EVENT",
      entityId: event.id,
      entityLabel: event.title,
      note: `Não cuida mais das inscrições: ${existing.staffMember.name}`,
    });
  });
  refresh(eventId);
}
