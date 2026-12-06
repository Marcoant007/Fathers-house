"use server";

import { revalidatePath } from "next/cache";
import { getActor, hasRole, isEditor, audit, diff } from "@/lib/auth-and-audit";
import { eventSchema, type EventFormValues } from "@/lib/schemas/event";
import { closesAtFromDate } from "@/lib/registration-rules";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugify";
import { deleteBlobIfExists } from "@/lib/blob";
import { refreshRosterForDates } from "@/lib/roster-sync";
import type { Prisma } from "@/generated/prisma/client";
import { resolveEventEnd } from "@/lib/datetime";
import { formImages, keepOnlyImages, parseFormFieldsInput, readFormFields, type FormField } from "@/lib/event-form";

/**
 * Perguntas extras do formulário. Sem o campo no envio (ex.: modo "Sem inscrição",
 * o editor nem aparece) mantém as que já existiam. Líder não sobe imagem: só
 * continuam as fotos que a Mídia já tinha colocado.
 */
function readFormFieldsFromForm(
  formData: FormData,
  previous: FormField[],
  editor: boolean
): { ok: true; fields: FormField[] } | { ok: false; error: string } {
  if (!formData.has("formFields")) return { ok: true, fields: previous };
  const parsed = parseFormFieldsInput(String(formData.get("formFields") ?? "[]"));
  if (!parsed.ok) return parsed;
  return { ok: true, fields: editor ? parsed.fields : keepOnlyImages(parsed.fields, formImages(previous)) };
}

async function uniqueSlug(title: string, ignoreId?: string): Promise<string> {
  const base = slugify(title) || "evento";
  let slug = base;
  let n = 1;
  while (await prisma.event.findFirst({ where: { slug, id: { not: ignoreId } } })) {
    n += 1;
    slug = `${base}-${n}`;
  }
  return slug;
}

function readForm(formData: FormData) {
  return {
    title: String(formData.get("title") ?? ""),
    startsAt: String(formData.get("startsAt") ?? ""),
    endsAt: String(formData.get("endsAt") ?? ""),
    location: String(formData.get("location") ?? ""),
    registrationUrl: String(formData.get("registrationUrl") ?? ""),
    categoryId: String(formData.get("categoryId") ?? ""),
    coverPath: String(formData.get("coverPath") ?? ""),
    ministryId: String(formData.get("ministryId") ?? ""),
    isFeatured: formData.get("isFeatured") === "on",
    description: String(formData.get("description") ?? ""),
    registrationMode: String(formData.get("registrationMode") ?? "NONE"),
    capacity: String(formData.get("capacity") ?? ""),
    registrationClosesOn: String(formData.get("registrationClosesOn") ?? ""),
    askPartySize: formData.get("askPartySize") === "on",
    askFirstTime: formData.get("askFirstTime") === "on",
  };
}

/** Campos de inscrição do evento, já no formato do banco. */
function registrationData(data: EventFormValues) {
  const internal = data.registrationMode === "INTERNAL";
  return {
    registrationMode: data.registrationMode,
    registrationUrl: data.registrationMode === "EXTERNAL" ? data.registrationUrl || null : null,
    capacity: internal && typeof data.capacity === "number" ? data.capacity : null,
    registrationClosesAt: internal && data.registrationClosesOn ? closesAtFromDate(data.registrationClosesOn) : null,
    askPartySize: internal && data.askPartySize,
    askFirstTime: internal && data.askFirstTime,
  };
}

export type EventActionState =
  | { error?: string; fieldErrors?: Record<string, string>; redirectTo?: undefined }
  | { redirectTo: string; error?: undefined; fieldErrors?: undefined }
  | undefined;

export async function createEvent(
  intent: "draft" | "submit" | "publish",
  _prev: EventActionState,
  formData: FormData
): Promise<EventActionState> {
  const actor = await getActor();
  const raw = readForm(formData);
  const parsed = eventSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: "Confira os campos destacados.", fieldErrors: flatten(parsed.error) };
  }
  const data = parsed.data;

  const editor = isEditor(actor);
  const form = readFormFieldsFromForm(formData, [], editor);
  if (!form.ok) return { error: form.error, fieldErrors: { formFields: form.error } };
  const lider = hasRole(actor, "LIDER", data.ministryId || undefined);
  if (!editor && !lider) return { error: "Você não tem permissão para criar eventos." };
  if (!editor && !data.ministryId) return { error: "Líder precisa escolher o ministério." };

  let status: "DRAFT" | "PENDING" | "PUBLISHED" = "DRAFT";
  if (intent === "submit") status = "PENDING";
  if (intent === "publish") {
    if (!editor) return { error: "Líder envia para aprovação, não publica direto." };
    status = "PUBLISHED";
  }

  const slug = await uniqueSlug(data.title);

  const event = await prisma.$transaction(async (tx) => {
    const created = await tx.event.create({
      data: {
        title: data.title,
        slug,
        description: data.description || null,
        startsAt: data.startsAt,
        ...resolveEventEnd(data.startsAt, data.endsAt),
        location: data.location || null,
        ...registrationData(data),
        formFields: form.fields as unknown as Prisma.InputJsonValue,
        categoryId: data.categoryId || null,
        coverPath: editor ? data.coverPath || null : null,
        ministryId: data.ministryId || null,
        isFeatured: editor ? data.isFeatured : false,
        status,
        publishedAt: status === "PUBLISHED" ? new Date() : null,
        createdById: actor.id,
        updatedById: actor.id,
      },
    });
    await audit(tx, actor, {
      action: status === "PUBLISHED" ? "PUBLISH" : status === "PENDING" ? "SUBMIT" : "CREATE",
      entityType: "EVENT",
      entityId: created.id,
      entityLabel: created.title,
    });
    return created;
  });

  if (status === "PUBLISHED") await refreshRosterForDates(actor, [event.startsAt]);
  revalidatePath("/", "layout");
  revalidatePath("/backstage/eventos");
  return {
    redirectTo:
      status === "PUBLISHED"
        ? "/backstage/eventos?saved=publish"
        : `/backstage/eventos/${event.id}?saved=${intent}`,
  };
}

export async function updateEvent(
  id: string,
  intent: "draft" | "submit" | "publish",
  _prev: EventActionState,
  formData: FormData
): Promise<EventActionState> {
  const actor = await getActor();
  const raw = readForm(formData);
  const parsed = eventSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: "Confira os campos destacados.", fieldErrors: flatten(parsed.error) };
  }
  const data = parsed.data;
  const editor = isEditor(actor);
  let oldCoverPath: string | null = null;
  let removedImages: string[] = [];
  let touched: Date[] = [];

  const current = await prisma.event.findUnique({ where: { id }, select: { formFields: true } });
  const previousFields = readFormFields(current?.formFields);
  const form = readFormFieldsFromForm(formData, previousFields, editor);
  if (!form.ok) return { error: form.error, fieldErrors: { formFields: form.error } };

  await prisma.$transaction(async (tx) => {
    const before = await tx.event.findUniqueOrThrow({ where: { id } });

    const ownDraft = hasRole(actor, "LIDER", before.ministryId) && before.createdById === actor.id;
    const canEdit = editor || (ownDraft && before.status !== "PUBLISHED");
    if (!canEdit) throw new Error("Sem permissão para editar este evento.");

    let status = before.status;
    if (intent === "submit") status = "PENDING";
    if (intent === "publish") {
      if (!editor) throw new Error("Líder envia para aprovação, não publica direto.");
      status = "PUBLISHED";
    }
    if (intent === "draft" && !editor) status = "DRAFT";

    const slug = data.title !== before.title ? await uniqueSlug(data.title, id) : before.slug;

    const after = await tx.event.update({
      where: { id },
      data: {
        title: data.title,
        slug,
        description: data.description || null,
        startsAt: data.startsAt,
        ...resolveEventEnd(data.startsAt, data.endsAt),
        location: data.location || null,
        ...registrationData(data),
        formFields: form.fields as unknown as Prisma.InputJsonValue,
        categoryId: data.categoryId || null,
        coverPath: editor ? data.coverPath || null : before.coverPath,
        ministryId: data.ministryId || null,
        isFeatured: editor ? data.isFeatured : before.isFeatured,
        status,
        publishedAt: status === "PUBLISHED" && before.status !== "PUBLISHED" ? new Date() : before.publishedAt,
        reviewNote: intent === "submit" ? null : before.reviewNote,
        updatedById: actor.id,
      },
    });

    if (before.coverPath && before.coverPath !== after.coverPath) {
      oldCoverPath = before.coverPath;
    }
    const kept = formImages(form.fields);
    removedImages = [...formImages(readFormFields(before.formFields))].filter((path) => !kept.has(path));
    if (before.status === "PUBLISHED" || after.status === "PUBLISHED") touched = [before.startsAt, after.startsAt];

    await audit(tx, actor, {
      action: before.status !== "PUBLISHED" && after.status === "PUBLISHED" ? "PUBLISH" : "UPDATE",
      entityType: "EVENT",
      entityId: id,
      entityLabel: after.title,
      changes: diff(before, after) as Prisma.InputJsonValue,
    });
  });

  await deleteBlobIfExists(oldCoverPath);
  for (const path of removedImages) await deleteBlobIfExists(path);
  await refreshRosterForDates(actor, touched);

  revalidatePath("/", "layout");
  revalidatePath("/backstage/eventos");
  return {
    redirectTo:
      intent === "publish" ? "/backstage/eventos?saved=publish" : `/backstage/eventos/${id}?saved=${intent}`,
  };
}

export async function approveEvent(id: string) {
  const actor = await getActor();
  if (!isEditor(actor)) throw new Error("Só a mídia/admin aprova eventos.");

  const startsAt = await prisma.$transaction(async (tx) => {
    const before = await tx.event.findUniqueOrThrow({ where: { id } });
    const after = await tx.event.update({
      where: { id },
      data: { status: "PUBLISHED", publishedAt: new Date(), reviewNote: null, updatedById: actor.id },
    });
    await audit(tx, actor, {
      action: "PUBLISH",
      entityType: "EVENT",
      entityId: id,
      entityLabel: after.title,
      changes: diff(before, after) as Prisma.InputJsonValue,
    });
    return after.startsAt;
  });

  await refreshRosterForDates(actor, [startsAt]);
  revalidatePath("/", "layout");
  revalidatePath("/backstage/eventos");
}

export async function rejectEvent(id: string, note: string) {
  const actor = await getActor();
  if (!isEditor(actor)) throw new Error("Só a mídia/admin devolve eventos.");
  if (!note.trim()) throw new Error("Explica pro líder o motivo da devolução.");

  const wasPublished = await prisma.$transaction(async (tx) => {
    const before = await tx.event.findUniqueOrThrow({ where: { id } });
    const after = await tx.event.update({
      where: { id },
      data: { status: "DRAFT", reviewNote: note.trim(), updatedById: actor.id },
    });
    await audit(tx, actor, {
      action: "REJECT",
      entityType: "EVENT",
      entityId: id,
      entityLabel: after.title,
      note: note.trim(),
    });
    return before.status === "PUBLISHED" ? before.startsAt : null;
  });

  await refreshRosterForDates(actor, [wasPublished]);
  revalidatePath("/backstage/eventos");
}

export async function deleteEvent(id: string) {
  const actor = await getActor();
  if (!isEditor(actor)) throw new Error("Só a mídia/admin remove eventos.");

  const before = await prisma.$transaction(async (tx) => {
    const event = await tx.event.findUniqueOrThrow({ where: { id } });
    await tx.event.delete({ where: { id } });
    await audit(tx, actor, {
      action: "DELETE",
      entityType: "EVENT",
      entityId: id,
      entityLabel: event.title,
    });
    return event;
  });

  await deleteBlobIfExists(before.coverPath);
  for (const path of formImages(readFormFields(before.formFields))) await deleteBlobIfExists(path);
  if (before.status === "PUBLISHED") await refreshRosterForDates(actor, [before.startsAt]);

  revalidatePath("/", "layout");
  revalidatePath("/backstage/eventos");
}

function flatten(error: { issues: { path: PropertyKey[]; message: string }[] }) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
