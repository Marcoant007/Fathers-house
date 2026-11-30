import "server-only";
import { prisma } from "@/lib/prisma";
import { isEditor, type Actor } from "@/lib/auth-and-audit";
import { birthdayLabel, birthdayWhen, nextBirthday } from "@/lib/volunteer-details";

/**
 * Ministérios cujas equipes a pessoa pode ver: Admin e Mídia veem todos os que
 * têm voluntários; o líder vê só os ministérios que lidera.
 */
export async function getRosterMinistries(actor: Actor) {
  const ledIds = actor.roles.flatMap((r) => (r.role === "LIDER" && r.ministryId ? [r.ministryId] : []));
  const where = isEditor(actor)
    ? { OR: [{ hasRoster: true }, { memberships: { some: {} } }] }
    : { id: { in: ledIds } };

  return prisma.ministry.findMany({
    where,
    select: {
      id: true,
      name: true,
      icon: true,
      _count: { select: { memberships: { where: { status: "ACTIVE", volunteer: { active: true } } } } },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
}

/**
 * Equipe de um ministério, com onde mais cada pessoa serve. Quem chama já
 * conferiu que o ministério está em getRosterMinistries(actor). A resposta de
 * antecedentes nunca vem aqui (select explícito + omit global).
 */
export async function getMinistryRoster(ministryId: string) {
  return prisma.volunteerMembership.findMany({
    where: { ministryId, volunteer: { active: true } },
    select: {
      id: true,
      status: true,
      functions: { select: { function: { select: { id: true, name: true, sortOrder: true } } } },
      volunteer: {
        select: {
          id: true,
          name: true,
          phone: true,
          availability: true,
          sundayShift: true,
          termSigned: true,
          birthDay: true,
          birthMonth: true,
          birthYear: true,
          maritalStatus: true,
          city: true,
          baptized: true,
          convertedYear: true,
          memberships: {
            where: { ministryId: { not: ministryId } },
            select: {
              status: true,
              ministry: { select: { name: true } },
              functions: { select: { function: { select: { name: true, sortOrder: true } } } },
            },
            orderBy: { ministry: { name: "asc" } },
          },
        },
      },
    },
    orderBy: { volunteer: { name: "asc" } },
  });
}

export type RosterEntry = Awaited<ReturnType<typeof getMinistryRoster>>[number];

/** Funções do ministério (Professor(a), Auxiliar…) com quantas pessoas têm cada uma. */
export async function getMinistryFunctions(ministryId: string) {
  return prisma.ministryFunction.findMany({
    where: { ministryId },
    select: {
      id: true,
      name: true,
      _count: { select: { members: { where: { membership: { status: "ACTIVE", volunteer: { active: true } } } } } },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
}

/**
 * Quem faz aniversário nos próximos `days` dias, nas equipes que a pessoa pode
 * ver (Admin/Mídia: todas; líder: as que lidera), ou só em `ministryId`. Só equipe ativa, só quem
 * informou dia e mês. Ordem: mais perto primeiro.
 */
export async function getUpcomingBirthdays(
  actor: Actor,
  { ministryId, days = 30, now = new Date() }: { ministryId?: string; days?: number; now?: Date } = {}
) {
  const ledIds = actor.roles.flatMap((r) => (r.role === "LIDER" && r.ministryId ? [r.ministryId] : []));
  const visible = isEditor(actor) ? null : ledIds;
  // Um ministério só (painel do ministério), desde que a pessoa possa ver.
  const only = ministryId && (!visible || visible.includes(ministryId)) ? [ministryId] : visible;
  const ministryWhere = only ? { ministryId: { in: only } } : {};

  const people = await prisma.volunteer.findMany({
    where: {
      active: true,
      birthDay: { not: null },
      birthMonth: { not: null },
      memberships: { some: { status: "ACTIVE", ...ministryWhere } },
    },
    select: {
      id: true,
      name: true,
      phone: true,
      birthDay: true,
      birthMonth: true,
      birthYear: true,
      memberships: {
        where: { status: "ACTIVE", ...ministryWhere },
        select: { ministry: { select: { name: true, sortOrder: true } } },
      },
    },
  });

  return people
    .map((p) => {
      const birth = { day: p.birthDay!, month: p.birthMonth!, year: p.birthYear };
      const next = nextBirthday(birth, now);
      return {
        id: p.id,
        name: p.name,
        phone: p.phone,
        ...next,
        when: birthdayWhen(birth, next.daysUntil, now),
        date: birthdayLabel(birth.day, birth.month),
        ministries: p.memberships
          .map((m) => m.ministry)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((m) => m.name),
      };
    })
    .filter((p) => p.daysUntil <= days)
    .sort((a, b) => a.daysUntil - b.daysUntil || a.name.localeCompare(b.name, "pt-BR"));
}

export type UpcomingBirthday = Awaited<ReturnType<typeof getUpcomingBirthdays>>[number];
