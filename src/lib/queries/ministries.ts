import "server-only";
import { prisma } from "@/lib/prisma";

/** Painel: todos (ministérios do site e departamentos só de voluntariado). */
export async function getMinistries() {
  return prisma.ministry.findMany({ orderBy: { sortOrder: "asc" } });
}

/** Site público: só os marcados pra aparecer no site. */
export async function getPublicMinistries() {
  return prisma.ministry.findMany({ where: { showOnSite: true }, orderBy: { sortOrder: "asc" } });
}

/** Painel: quantos líderes (ativos) cada ministério tem — pros números da tela. */
export async function getMinistryLeaderCounts() {
  const rows = await prisma.staffRole.groupBy({
    by: ["ministryId"],
    where: { role: "LIDER", ministryId: { not: null }, staffMember: { active: true } },
    _count: { _all: true },
  });
  return new Map(rows.map((row) => [row.ministryId as string, row._count._all]));
}
