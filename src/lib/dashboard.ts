// Regras dos painéis da Visão geral (FA-37). Funções puras, testadas em
// dashboard.test.ts. Nada aqui toca o banco.
import { addMonths, currentMonth } from "@/lib/roster-period";

/** Mesmo limite da montagem da escala: 3x no mês = atenção, 4x ou mais = demais. */
export const LOAD_WARNING = 3;
export const LOAD_DANGER = 4;

export type Level = "danger" | "warning" | "ok";

export function loadLevel(times: number): Level {
  if (times >= LOAD_DANGER) return "danger";
  if (times >= LOAD_WARNING) return "warning";
  return "ok";
}

/**
 * Qual mês de escala o painel mostra: o do mês que vem (é o que os líderes
 * estão montando), senão o deste mês, senão o primeiro ainda aberto pra resposta.
 */
export function pickDashboardPeriod<P extends { month: string; closesAt: Date }>(
  periods: P[],
  now: Date = new Date()
): P | null {
  const current = currentMonth(now);
  const byMonth = (month: string) => periods.find((p) => p.month === month);
  return (
    byMonth(addMonths(current, 1)) ??
    byMonth(current) ??
    [...periods]
      .filter((p) => p.month >= current && p.closesAt.getTime() >= now.getTime())
      .sort((a, b) => a.month.localeCompare(b.month))[0] ??
    null
  );
}

export type RosterStatus = "published" | "draft" | "none";

export const ROSTER_STATUS_LABEL: Record<RosterStatus, string> = {
  published: "Publicada",
  draft: "Rascunho",
  none: "Não começou",
};

/**
 * Resumo da escala de um ministério no mês.
 * - vagas faltando: dias em que o ministério serve com menos gente que a meta
 *   (sem meta, conta o dia sem ninguém escalado);
 * - só conta "vagas" depois que a montagem começou (antes disso é tudo vaga).
 */
export function rosterSummary(input: {
  teamIds: string[];
  answeredIds: Set<string>;
  slots: { id: string; skipped: boolean; assigned: number }[];
  target: number;
  published: boolean;
}) {
  const answered = input.teamIds.filter((id) => input.answeredIds.has(id)).length;
  const served = input.slots.filter((s) => !s.skipped);
  const assignedTotal = served.reduce((sum, s) => sum + s.assigned, 0);
  const status: RosterStatus = input.published ? "published" : assignedTotal > 0 ? "draft" : "none";
  const need = Math.max(input.target, 1);
  const gaps = status === "none" ? null : served.filter((s) => s.assigned < need).length;
  return { total: input.teamIds.length, answered, missing: input.teamIds.length - answered, status, gaps };
}

/** Meta por culto: soma das funções com meta, senão a meta geral do ministério (0 = sem meta). */
export function rosterTarget(perService: number, functions: { perService: number }[]): number {
  const byFunction = functions.reduce((sum, f) => sum + f.perService, 0);
  return byFunction > 0 ? byFunction : perService;
}

/** Fração 0–1 → cor da barra de respostas. */
export function answeredLevel(answered: number, total: number): Level {
  if (total === 0) return "ok";
  const pct = answered / total;
  if (pct < 0.5) return "danger";
  if (pct < 0.8) return "warning";
  return "ok";
}

/** Função com pouca gente: só 1 pessoa = risco alto, 2 = atenção. */
export function functionRisk(people: number): Level {
  if (people <= 1) return "danger";
  if (people === 2) return "warning";
  return "ok";
}

/**
 * Quem está escalado em mais de um ministério no mês, somando todas as
 * escalas (nenhum líder sozinho enxerga isso). Mais vezes primeiro.
 */
export function crossMinistryLoad(assignments: { volunteerId: string; ministryId: string }[]) {
  const byPerson = new Map<string, { times: number; ministries: Set<string> }>();
  for (const a of assignments) {
    const entry = byPerson.get(a.volunteerId) ?? { times: 0, ministries: new Set<string>() };
    entry.times += 1;
    entry.ministries.add(a.ministryId);
    byPerson.set(a.volunteerId, entry);
  }
  return [...byPerson.entries()]
    .filter(([, e]) => e.ministries.size > 1)
    .map(([volunteerId, e]) => ({ volunteerId, times: e.times, ministryIds: [...e.ministries] }))
    .sort((a, b) => b.times - a.times || b.ministryIds.length - a.ministryIds.length);
}

/** Lembrete pro grupo do ministério com quem ainda não respondeu. */
export function reminderMessage(input: {
  monthName: string;
  deadline: string;
  url: string;
  missingFirstNames: string[];
}): string {
  const names = input.missingFirstNames;
  const who =
    names.length === 0
      ? ""
      : names.length === 1
        ? `Falta só ${names[0]} responder.\n`
        : `Ainda faltam ${names.length} pessoas: ${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}.\n`;
  return `Oi, pessoal! 🙌 Escala de ${input.monthName}: ${who}Marque até ${input.deadline} em quais cultos e eventos você pode servir:\n${input.url}`;
}
