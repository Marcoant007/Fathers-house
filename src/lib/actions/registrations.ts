"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getActor, audit } from "@/lib/auth-and-audit";
import { canSeeRegistrations, takenSpots } from "@/lib/registrations";
import { registrationState, spotsLeft } from "@/lib/registration-rules";
import { registrationSchema } from "@/lib/schemas/registration";
import { readAnswers, readFormFields, type Answers } from "@/lib/event-form";
import type { Prisma } from "@/generated/prisma/client";

export type RegisterState =
  | { ok: true; firstName: string; already: boolean; people?: number }
  | { ok?: false; error: string; fieldErrors?: Record<string, string>}
  | undefined;

/**
 * Acompanhantes do formulário: campos numerados a partir da 2ª pessoa
 * (companion2Name, companion2Phone, companion2FirstTime…).
 */
function readCompanions(formData: FormData, askFirstTime: boolean) {
  const out: { name: string; phone: string; firstTime: boolean | null }[] = [];
  for (let n = 2; n <= 21; n++) {
    if (!formData.has(`companion${n}Name`)) break;
    out.push({
      name: String(formData.get(`companion${n}Name`) ?? ""),
      phone: String(formData.get(`companion${n}Phone`) ?? ""),
      // Caixinha marcada = 1ª vez; desmarcada = já participou.
      firstTime: askFirstTime ? formData.get(`companion${n}FirstTime`) === "sim" : null,
    });
  }
  return out;
}

/** Envio mais rápido que isso é robô (o formulário manda a hora em que foi aberto). */
const MIN_FILL_MS = 2500;

/**
 * Inscrição pública (FA-29). Sem login. Anti-spam: campo escondido (honeypot) +
 * tempo mínimo de preenchimento + um WhatsApp por evento (índice único).
 */
export async function registerForEvent(slug: string, _prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const firstName = String(formData.get("name") ?? "").trim().split(/\s+/)[0] || "";

  // Robô preencheu o campo escondido: finge que deu certo e não salva nada.
  if (String(formData.get("website") ?? "") !== "") return { ok: true, firstName, already: false };
  const openedAt = Number(formData.get("t") ?? 0);
  if (!openedAt || Date.now() - openedAt < MIN_FILL_MS) {
    return { error: "Opa, foi rápido demais. Confira os dados e envie de novo." };
  }

  const event = await prisma.event.findUnique({ where: { slug } });
  if (!event || event.status !== "PUBLISHED" || event.registrationMode !== "INTERNAL") {
    return { error: "Este evento não está recebendo inscrições pelo site." };
  }

  const parsed = registrationSchema.safeParse({
    name: formData.get("name") ?? "",
    phone: formData.get("phone") ?? "",
    partySize: event.askPartySize ? (formData.get("partySize") ?? "1") : "1",
    firstTime: event.askFirstTime ? (formData.get("firstTime") ?? "") : "",
    consent: formData.get("consent") ?? "",
    source: formData.get("source") ?? "site",
    companions: event.askPartySize ? readCompanions(formData, event.askFirstTime) : [],
  });
  // Perguntas extras: quem inscreve responde todas; cada acompanhante, as "pra cada pessoa".
  const fields = readFormFields(event.formFields);
  const partySize = parsed.success ? parsed.data.partySize : 1;
  const answersByPerson: Answers[] = [];
  const answerErrors: Record<string, string> = {};
  for (let person = 1; person <= partySize; person++) {
    const { answers, errors } = readAnswers(fields, formData, person);
    answersByPerson.push(answers);
    Object.assign(answerErrors, errors);
  }

  if (!parsed.success || Object.keys(answerErrors).length > 0) {
    const fieldErrors: Record<string, string> = { ...answerErrors };
    for (const issue of parsed.success ? [] : parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { error: "Confira os campos destacados.", fieldErrors };
  }
  const data = parsed.data;
  const json = (answers: Answers | undefined) => (answers ?? {}) as Prisma.InputJsonValue;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Trava a linha do evento: duas inscrições ao mesmo tempo não estouram as vagas.
      await tx.$queryRaw`SELECT id FROM events WHERE id = ${event.id}::uuid FOR UPDATE`;

      // Quem inscreve: um WhatsApp por evento (índice único parcial no banco).
      const existing = await tx.eventRegistration.findFirst({
        where: { eventId: event.id, phone: data.phone, groupLeaderId: null },
      });
      if (existing?.status === "CONFIRMED") return { already: true } as const;

      // Acompanhante com WhatsApp próprio que já se inscreveu sozinho: não duplica.
      const ownPhones = data.companions.map((c) => c.phone).filter((phone) => phone !== data.phone);
      if (ownPhones.length > 0) {
        const taken = await tx.eventRegistration.findMany({
          where: { eventId: event.id, status: "CONFIRMED", groupLeaderId: null, phone: { in: ownPhones } },
          select: { phone: true },
        });
        if (taken.length > 0) {
          const index = data.companions.findIndex((c) => c.phone === taken[0].phone);
          return {
            error: "Uma das pessoas já tem inscrição própria neste evento.",
            fieldErrors: { [`companion${index + 2}Phone`]: "Esse WhatsApp já está inscrito neste evento. Tire essa pessoa da lista." },
          } as const;
        }
      }

      const taken = await takenSpots(event.id, tx);
      const state = registrationState(event, taken);
      if (state === "closed") return { error: "As inscrições pra este evento já encerraram." } as const;
      const left = spotsLeft(event.capacity, taken);
      if (state === "full" || (left !== null && data.partySize > left)) {
        return {
          error: left ? `Só restam ${left} vaga${left > 1 ? "s" : ""}.` : "As vagas esgotaram.",
        } as const;
      }

      // Cada pessoa é uma linha (partySize 1): a lista mostra todo mundo e
      // cada um ganha o próprio "Marcar presença".
      const common = {
        partySize: 1,
        companions: [],
        source: data.source,
        consentAt: new Date(),
        status: "CONFIRMED" as const,
        seenAt: null,
        checkedInAt: null,
      };
      const leaderFields = { ...common, name: data.name, firstTime: data.firstTime, answers: json(answersByPerson[0]) };
      let leaderId: string;
      if (existing) {
        // Tinha cancelado e se inscreveu de novo: a turma da vez anterior sai.
        await tx.eventRegistration.update({ where: { id: existing.id }, data: leaderFields });
        await tx.eventRegistration.deleteMany({ where: { groupLeaderId: existing.id } });
        leaderId = existing.id;
      } else {
        const created = await tx.eventRegistration.create({
          data: { ...leaderFields, eventId: event.id, phone: data.phone },
        });
        leaderId = created.id;
      }
      if (data.companions.length > 0) {
        await tx.eventRegistration.createMany({
          data: data.companions.map((c, i) => ({
            ...common,
            answers: json(answersByPerson[i + 1]),
            eventId: event.id,
            groupLeaderId: leaderId,
            name: c.name,
            phone: c.phone,
            firstTime: c.firstTime,
          })),
        });
      }
      return { already: false } as const;
    });

    if ("error" in result) {
      return {
        error: result.error ?? "Não deu pra concluir a inscrição.",
        fieldErrors: "fieldErrors" in result ? result.fieldErrors : undefined,
      };
    }
    return { ok: true, firstName: data.name.split(/\s+/)[0], already: result.already, people: data.partySize };
  } catch (err) {
    console.error("registerForEvent", err);
    return { error: "Não consegui salvar sua inscrição agora. Tente de novo em instantes." };
  }
}

// ---------------------------------------------------------------------
// Equipe (FA-31)
// Na auditoria vai só o nome do evento, nunca o nome/WhatsApp da pessoa: o
// audit_logs não pode ser apagado, e a inscrição precisa sumir em 90 dias (LGPD).
// ---------------------------------------------------------------------

async function loadForStaff(id: string) {
  const actor = await getActor();
  const registration = await prisma.eventRegistration.findUniqueOrThrow({
    where: { id },
    include: { event: { select: { id: true, title: true, ministryId: true } } },
  });
  if (!canSeeRegistrations(actor, registration.event)) throw new Error("Sem permissão.");
  return { actor, registration };
}

export async function setRegistrationCheckIn(id: string, present: boolean) {
  const { actor, registration } = await loadForStaff(id);
  await prisma.$transaction(async (tx) => {
    await tx.eventRegistration.update({ where: { id }, data: { checkedInAt: present ? new Date() : null } });
    await audit(tx, actor, {
      action: "UPDATE",
      entityType: "REGISTRATION",
      entityId: id,
      entityLabel: `Inscrição · ${registration.event.title}`,
      changes: { presenca: { from: !!registration.checkedInAt, to: present } },
    });
  });
  revalidatePath(`/backstage/inscricoes/${registration.event.id}`);
}

export async function setRegistrationCancelled(id: string, cancelled: boolean) {
  const { actor, registration } = await loadForStaff(id);
  await prisma.$transaction(async (tx) => {
    await tx.eventRegistration.update({
      where: { id },
      data: { status: cancelled ? "CANCELLED" : "CONFIRMED", checkedInAt: cancelled ? null : registration.checkedInAt },
    });
    await audit(tx, actor, {
      action: "UPDATE",
      entityType: "REGISTRATION",
      entityId: id,
      entityLabel: `Inscrição · ${registration.event.title}`,
      changes: { status: { from: registration.status, to: cancelled ? "CANCELLED" : "CONFIRMED" } },
    });
  });
  revalidatePath(`/backstage/inscricoes/${registration.event.id}`);
  revalidatePath("/backstage/inscricoes");
}

/**
 * Exclui de vez uma inscrição já cancelada (ex.: teste, engano). Quem inscreveu
 * leva junto quem veio com ele — por isso só dá quando o grupo todo já está
 * cancelado; senão apagaria gente confirmada sem querer.
 */
export async function deleteRegistration(id: string) {
  const { actor, registration } = await loadForStaff(id);
  if (registration.status !== "CANCELLED") throw new Error("Cancele a inscrição antes de excluir.");

  const members = await prisma.eventRegistration.findMany({
    where: { groupLeaderId: id },
    select: { status: true },
  });
  if (members.some((m) => m.status === "CONFIRMED")) {
    throw new Error("Cancele antes quem veio junto.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.eventRegistration.delete({ where: { id } }); // acompanhantes saem junto (ON DELETE CASCADE)
    await audit(tx, actor, {
      action: "DELETE",
      entityType: "REGISTRATION",
      entityId: id,
      entityLabel: `Inscrição · ${registration.event.title}`,
      changes: { pessoas: 1 + members.length },
    });
  });
  revalidatePath(`/backstage/inscricoes/${registration.event.id}`);
  revalidatePath("/backstage/inscricoes");
}
