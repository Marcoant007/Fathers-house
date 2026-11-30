import "server-only";
import { prisma } from "@/lib/prisma";
import { crossMinistryLoad, rosterSummary, rosterTarget } from "@/lib/dashboard";

type MinistryRef = { id: string; name: string };

/**
 * Números da escala do mês pros painéis da Visão geral. Quem chama já filtrou
 * `ministries` pelo que a pessoa pode ver (getRosterMinistries). Nomes só vêm
 * pra lista de quem falta / carga / vários ministérios; telefone e detalhes não.
 */
export async function getRosterDashboard(period: { id: string }, ministries: MinistryRef[]) {
  const ids = ministries.map((m) => m.id);
  const [memberships, slots, assignments, publications, targets] = await Promise.all([
    prisma.volunteerMembership.findMany({
      where: { ministryId: { in: ids }, volunteer: { active: true } },
      select: {
        ministryId: true,
        status: true,
        volunteerId: true,
        volunteer: { select: { name: true } },
        functions: { select: { functionId: true } },
      },
      orderBy: { volunteer: { name: "asc" } },
    }),
    prisma.rosterSlot.findMany({
      where: { periodId: period.id },
      select: { id: true, label: true, startsAt: true, skips: { select: { ministryId: true } } },
      orderBy: { startsAt: "asc" },
    }),
    // Todas as escalas do mês (de todos os ministérios): a carga é da pessoa, não do ministério.
    prisma.rosterAssignment.findMany({
      where: { slot: { periodId: period.id } },
      select: { ministryId: true, volunteerId: true, slotId: true },
    }),
    prisma.rosterPublication.findMany({ where: { periodId: period.id }, select: { ministryId: true } }),
    prisma.ministry.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        rosterPerService: true,
        rosterPriority: true,
        functions: { select: { id: true, name: true, perService: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] },
      },
    }),
  ]);

  const active = memberships.filter((m) => m.status === "ACTIVE");
  const teamVolunteerIds = [...new Set(active.map((m) => m.volunteerId))];
  const responses = await prisma.availabilityResponse.findMany({
    where: { periodId: period.id, volunteerId: { in: teamVolunteerIds } },
    select: { volunteerId: true, slots: { select: { slotId: true } } },
  });
  const answeredIds = new Set(responses.map((r) => r.volunteerId));
  const yesBySlot = new Map<string, Set<string>>();
  for (const r of responses)
    for (const s of r.slots) {
      const set = yesBySlot.get(s.slotId) ?? new Set<string>();
      set.add(r.volunteerId);
      yesBySlot.set(s.slotId, set);
    }

  const publishedIds = new Set(publications.map((p) => p.ministryId));
  const timesByVolunteer = new Map<string, number>();
  for (const a of assignments) timesByVolunteer.set(a.volunteerId, (timesByVolunteer.get(a.volunteerId) ?? 0) + 1);
  const names = new Map(memberships.map((m) => [m.volunteerId, m.volunteer.name]));
  const ministryName = new Map(ministries.map((m) => [m.id, m.name]));
  const now = Date.now();

  const perMinistry = ministries.map((ministry) => {
    const team = active.filter((m) => m.ministryId === ministry.id);
    const teamIds = team.map((m) => m.volunteerId);
    const here = assignments.filter((a) => a.ministryId === ministry.id);
    const target = targets.find((t) => t.id === ministry.id);
    const ministrySlots = slots.map((s) => ({
      id: s.id,
      label: s.label,
      startsAt: s.startsAt,
      upcoming: s.startsAt.getTime() > now,
      skipped: s.skips.some((k) => k.ministryId === ministry.id),
      assigned: here.filter((a) => a.slotId === s.id).length,
      yes: teamIds.filter((id) => yesBySlot.get(s.id)?.has(id)).length,
    }));
    const summary = rosterSummary({
      teamIds,
      answeredIds,
      slots: ministrySlots,
      target: target ? rosterTarget(target.rosterPerService, target.functions) : 0,
      published: publishedIds.has(ministry.id),
    });
    const hereByVolunteer = new Map<string, number>();
    for (const a of here) hereByVolunteer.set(a.volunteerId, (hereByVolunteer.get(a.volunteerId) ?? 0) + 1);

    return {
      ...ministry,
      ...summary,
      priority: target?.rosterPriority ?? false,
      interested: memberships.filter((m) => m.ministryId === ministry.id && m.status === "INTERESTED").length,
      missingPeople: team.filter((m) => !answeredIds.has(m.volunteerId)).map((m) => ({ id: m.volunteerId, name: m.volunteer.name })),
      load: team
        .map((m) => ({
          id: m.volunteerId,
          name: m.volunteer.name,
          here: hereByVolunteer.get(m.volunteerId) ?? 0,
          times: timesByVolunteer.get(m.volunteerId) ?? 0,
        }))
        .sort((a, b) => b.times - a.times || a.name.localeCompare(b.name, "pt-BR")),
      slots: ministrySlots,
      functions: (target?.functions ?? []).map((f) => ({
        id: f.id,
        name: f.name,
        people: team.filter((m) => m.functions.some((x) => x.functionId === f.id)).length,
      })),
    };
  });

  const cross = crossMinistryLoad(assignments.filter((a) => ministryName.has(a.ministryId)));
  const missingNames = cross.filter((c) => !names.has(c.volunteerId)).map((c) => c.volunteerId);
  if (missingNames.length) {
    const extra = await prisma.volunteer.findMany({ where: { id: { in: missingNames } }, select: { id: true, name: true } });
    for (const v of extra) names.set(v.id, v.name);
  }

  return {
    perMinistry,
    team: { total: teamVolunteerIds.length, answered: teamVolunteerIds.filter((id) => answeredIds.has(id)).length },
    crossMinistry: cross.map((c) => ({
      id: c.volunteerId,
      name: names.get(c.volunteerId) ?? "—",
      times: c.times,
      ministries: c.ministryIds.map((id) => ministryName.get(id) ?? "").filter(Boolean),
    })),
  };
}

export type RosterDashboard = Awaited<ReturnType<typeof getRosterDashboard>>;
export type MinistryDashboard = RosterDashboard["perMinistry"][number];

/** Quantos eventos e avisos esperam aprovação da Mídia. */
export async function getPendingApprovals() {
  const [events, announcements] = await Promise.all([
    prisma.event.count({ where: { status: "PENDING" } }),
    prisma.announcement.count({ where: { status: "PENDING" } }),
  ]);
  return { events, announcements };
}
