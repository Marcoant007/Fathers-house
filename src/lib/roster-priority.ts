// Prioridade na escala (FA-38). Funções puras, testadas em roster-priority.test.ts.
// Ministério com prioridade (ex.: Recepção & Staff) monta primeiro: quem está
// escalado nele num dia não pode ser escalado em outro ministério no mesmo dia
// (dia no horário de Brasília, manhã e noite contam como o mesmo dia).
import { describeSlot } from "@/lib/roster-period";

export type PriorityAssignment = {
  volunteerId: string;
  ministryId: string;
  ministryName: string;
  priority: boolean;
  startsAt: Date;
};

export const dayKey = (startsAt: Date) => describeSlot(startsAt).dateKey;
export const blockKey = (dateKey: string, volunteerId: string) => `${dateKey}:${volunteerId}`;

/**
 * `dia:pessoa` → ministério com prioridade em que a pessoa já está nesse dia.
 * O próprio ministério (`ministryId`) não bloqueia a si mesmo.
 */
export function priorityBlocks(assignments: PriorityAssignment[], ministryId: string): Map<string, string> {
  const blocks = new Map<string, string>();
  for (const a of assignments) {
    if (!a.priority || a.ministryId === ministryId) continue;
    const key = blockKey(dayKey(a.startsAt), a.volunteerId);
    if (!blocks.has(key)) blocks.set(key, a.ministryName);
  }
  return blocks;
}

export function blockedMessage(personName: string, ministryName: string) {
  return `${personName} já está escalado(a) em ${ministryName} nesse dia, e ${ministryName} tem prioridade. Escolha outra pessoa.`;
}
