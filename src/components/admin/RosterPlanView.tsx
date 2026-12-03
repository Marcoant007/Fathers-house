import { AlertTriangle, Check, CheckCircle2, Clock, Star, Users } from "lucide-react";
import { cn } from "cn";
import { describeSlot, monthLabel } from "@/lib/roster-period";
import { blockKey, dayKey, priorityBlocks } from "@/lib/roster-priority";
import type { getRosterPlan } from "@/lib/queries/roster";
import {
  ClearRosterButton,
  CopyRosterButton,
  PublishRosterButton,
  SuggestRosterDialog,
} from "@/components/admin/RosterBuilder";
import { RosterBoard, type BoardAssignment, type BoardNeed, type BoardPerson, type BoardSlot } from "@/components/admin/RosterBoard";

// Montar a escala do ministério no mês (tela C): lista de cultos/eventos à
// esquerda, o dia escolhido à direita, função digitada na hora. Ainda é prévia:
// só o painel vê.

export type PlanPersonRow = {
  volunteerId: string;
  name: string;
  functions: { id: string; name: string }[];
  /** slotId → "yes" | "no". Ausente = não respondeu sobre esse culto. */
  answers: Map<string, "yes" | "no">;
};

type Slot = { id: string; label: string; startsAt: Date; eventId: string | null };
type Plan = Awaited<ReturnType<typeof getRosterPlan>>;

const publishedFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

// Componente de servidor: roda uma vez por pedido, então ler o relógio aqui é seguro.
const hasPassed = (d: Date) => d.getTime() <= Date.now();

/** ["A"] → "A"; ["A", "B"] → "A e B" */
const listNames = (names: string[]) =>
  names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;

/** "Maria Aparecida da Silva" → "Maria Silva" (cabe melhor na mensagem do grupo). */
const shortName = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1]}` : parts[0];
};

export function RosterPlanView({
  period,
  ministry,
  slots,
  people,
  plan,
  open,
  deadline,
}: {
  period: { id: string; month: string };
  ministry: { id: string; name: string };
  slots: Slot[];
  people: PlanPersonRow[];
  plan: Plan;
  open: boolean;
  deadline: string;
}) {
  const skipped = new Set(plan.skipped);
  const published = !!plan.publication;
  const publishedLabel = plan.publication ? publishedFormatter.format(plan.publication.publishedAt) : "";
  const byId = new Map(people.map((p) => [p.volunteerId, p]));

  const assignments: BoardAssignment[] = plan.here.map((a) => ({
    id: a.id,
    slotId: a.slotId,
    volunteerId: a.volunteerId,
    functionId: a.functionId,
    label: a.functionLabel ?? a.function?.name ?? "",
  }));

  // O que cada culto precisa: por função, ou um número só.
  const needs: BoardNeed[] = plan.functions.length
    ? plan.functions.filter((f) => f.perService > 0).map((f) => ({ functionId: f.id, label: f.name, count: f.perService }))
    : plan.perService > 0
      ? [{ functionId: null, label: "pessoa", count: plan.perService }]
      : [];

  const boardSlots: BoardSlot[] = slots.map((s) => {
    const d = describeSlot(s.startsAt);
    return {
      id: s.id,
      day: d.day,
      time: d.time,
      label: s.label,
      isEvent: !!s.eventId,
      past: hasPassed(s.startsAt),
      skipped: skipped.has(s.id),
    };
  });

  const boardPeople: BoardPerson[] = people.map((p) => ({
    volunteerId: p.volunteerId,
    name: p.name,
    usualFunction: p.functions[0]?.name ?? "",
    answers: Object.fromEntries(p.answers),
  }));

  const elsewhere = Object.fromEntries(plan.elsewhere.map((a) => [`${a.slotId}:${a.volunteerId}`, a.ministry.name]));
  // Quem já está num ministério com prioridade (ex.: Recepção & Staff) num dia fica
  // bloqueado aqui em todos os cultos desse dia: `slotId:volunteerId` → ministério.
  const dayBlocks = priorityBlocks(
    plan.elsewhere.map((a) => ({
      volunteerId: a.volunteerId,
      ministryId: a.ministryId,
      ministryName: a.ministry.name,
      priority: a.ministry.rosterPriority,
      startsAt: a.slot.startsAt,
    })),
    ministry.id
  );
  const blocked: Record<string, string> = {};
  if (dayBlocks.size > 0)
    for (const s of slots)
      for (const p of people) {
        const by = dayBlocks.get(blockKey(dayKey(s.startsAt), p.volunteerId));
        if (by) blocked[`${s.id}:${p.volunteerId}`] = by;
      }
  const waitingFor = plan.priorityAhead.filter((m) => !m.published).map((m) => m.name);
  const doneAhead = plan.priorityAhead.filter((m) => m.published).map((m) => m.name);
  const functionNames = [
    ...new Set([...plan.functions.map((f) => f.name), ...assignments.map((a) => a.label).filter(Boolean)]),
  ];

  // Mensagem do grupo: dia a dia, só os dias em que o ministério serve.
  const slotById = new Map(boardSlots.map((s) => [s.id, s]));
  const bySlot = new Map<string, BoardAssignment[]>();
  for (const a of assignments) bySlot.set(a.slotId, [...(bySlot.get(a.slotId) ?? []), a]);
  const served = boardSlots.filter((s) => !s.skipped);
  const days: { day: string; slots: BoardSlot[] }[] = [];
  for (const s of served) {
    const last = days[days.length - 1];
    if (last?.day === s.day) last.slots.push(s);
    else days.push({ day: s.day, slots: [s] });
  }
  const whatsapp = [
    `*Escala ${ministry.name} — ${monthLabel(period.month)}*`,
    ...days.map((d) =>
      [
        "",
        `*${d.day}*`,
        ...d.slots.map((s) => {
          const names = (bySlot.get(s.id) ?? []).map((a) => {
            const p = byId.get(a.volunteerId);
            return `${p ? shortName(p.name) : "?"}${a.label ? ` (${a.label})` : ""}`;
          });
          return `• ${s.time} · ${s.label}: ${names.length ? names.join(", ") : "a definir"}`;
        }),
      ].join("\n")
    ),
  ].join("\n");

  // Quantas vezes cada um (neste ministério).
  const timesHere = new Map<string, string[]>();
  for (const a of assignments) {
    const s = slotById.get(a.slotId);
    if (s) timesHere.set(a.volunteerId, [...(timesHere.get(a.volunteerId) ?? []), s.day]);
  }

  return (
    <section className="flex flex-col gap-4" aria-labelledby="previa-titulo">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="previa-titulo" className="flex flex-wrap items-center gap-2 text-lg font-extrabold">
          Escala · {ministry.name}
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-extrabold",
              published ? "bg-accent text-on-accent" : "bg-card text-soft shadow-sm"
            )}
          >
            {published ? "Publicada" : "Rascunho"}
          </span>
        </h3>
        {open ? (
          <p className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-xs font-bold text-soft shadow-sm">
            <Clock size={14} strokeWidth={2} aria-hidden="true" /> Respostas chegando até {deadline}
          </p>
        ) : null}
      </div>

      {plan.priority ? (
        <p className="flex items-start gap-2 rounded-2xl bg-accent/15 px-4 py-3 text-sm">
          <Star size={16} strokeWidth={2.25} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            <b>{ministry.name} monta primeiro.</b> Quem você escalar aqui fica bloqueado nos outros ministérios no mesmo dia.
          </span>
        </p>
      ) : waitingFor.length > 0 ? (
        <p role="status" className="flex items-start gap-2 rounded-2xl border-2 border-warning bg-card px-4 py-3 text-sm">
          <AlertTriangle size={16} strokeWidth={2.25} aria-hidden="true" className="mt-0.5 shrink-0 text-warning" />
          <span>
            <b>Espere {listNames(waitingFor)} publicar antes.</b> Quem estiver lá num dia não pode servir aqui no mesmo dia.
          </span>
        </p>
      ) : doneAhead.length > 0 ? (
        <p className="flex items-start gap-2 rounded-2xl bg-sand px-4 py-3 text-sm">
          <CheckCircle2 size={16} strokeWidth={2.25} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            <b>{listNames(doneAhead)} já publicou.</b> Quem está lá aparece bloqueado nos mesmos dias.
          </span>
        </p>
      ) : null}

      {/* Três passos, um bloco cada: montar → publicar → avisar no grupo. */}
      <div className="grid gap-4 md:grid-cols-3">
        <StepCard
          step={1}
          title="Montar"
          text={
            open
              ? "Escale clicando em “Escalar” ou arrastando o nome. Depois do prazo, confira de novo."
              : "Escale clicando em “Escalar” ou arrastando o nome. Ou deixe o sistema sugerir."
          }
        >
          <SuggestRosterDialog
            periodId={period.id}
            ministryId={ministry.id}
            ministryName={ministry.name}
            hasAssignments={assignments.length > 0}
            needs={
              plan.functions.length
                ? plan.functions.map((f) => ({ key: f.id, label: f.name, value: f.perService || 1 }))
                : [{ key: "", label: "Pessoas por culto", value: plan.perService || 2 }]
            }
          />
          {assignments.length > 0 ? <ClearRosterButton periodId={period.id} ministryId={ministry.id} /> : null}
        </StepCard>

        <StepCard
          step={2}
          title={published ? "Publicada" : "Publicar"}
          done={published}
          text={
            published
              ? `Em ${publishedLabel}${plan.publication?.publishedBy ? ` por ${plan.publication.publishedBy.name.split(" ")[0]}` : ""}. Cada um vê as próprias datas no link do mês.`
              : assignments.length === 0
                ? "Escale alguém primeiro. Depois, a equipe vê as próprias datas no link do mês."
                : "A equipe passa a ver as próprias datas no link do mês."
          }
        >
          <PublishRosterButton
            periodId={period.id}
            ministryId={ministry.id}
            ministryName={ministry.name}
            published={published}
            disabled={!published && assignments.length === 0}
          />
        </StepCard>

        <StepCard
          step={3}
          title="Avisar no grupo"
          text={
            assignments.length === 0
              ? "Quando tiver gente escalada, copia a escala pronta pro WhatsApp."
              : published
                ? "Copia a escala pronta, já com o link pra cada um ver as datas."
                : "Copia a escala pronta pra colar no grupo do ministério."
          }
        >
          <CopyRosterButton
            text={whatsapp}
            disabled={assignments.length === 0}
            linkPath={published ? `/escala/${period.month}` : undefined}
          />
        </StepCard>
      </div>

      <RosterBoard
        ministry={ministry}
        slots={boardSlots}
        people={boardPeople}
        assignments={assignments}
        needs={needs}
        elsewhere={elsewhere}
        blocked={blocked}
        functionNames={functionNames}
      />

      <details className="rounded-3xl bg-card p-5 shadow-sm">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-extrabold">
          <Users size={16} strokeWidth={2} aria-hidden="true" /> Quantas vezes cada um no mês
        </summary>
        <p className="mt-1 text-xs text-soft">Pra dividir igual. Conta só neste ministério.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[...people]
            .sort((a, b) => (timesHere.get(b.volunteerId)?.length ?? 0) - (timesHere.get(a.volunteerId)?.length ?? 0))
            .map((p) => {
              const times = timesHere.get(p.volunteerId) ?? [];
              return (
                <li key={p.volunteerId} className="flex items-start gap-3">
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
                      times.length ? "bg-accent text-on-accent" : "bg-sand text-soft"
                    )}
                  >
                    {times.length}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-extrabold">{p.name}</span>
                    <span className="text-xs text-soft">{times.length ? times.join(", ") : "Ainda não escalado"}</span>
                  </span>
                </li>
              );
            })}
        </ul>
      </details>
    </section>
  );
}

/** Um passo da escala (montar / publicar / avisar): número, título, uma frase e o botão. */
function StepCard({
  step,
  title,
  text,
  done = false,
  children,
}: {
  step: number;
  title: string;
  text: string;
  done?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-card p-5 shadow-sm">
      <h4 className="flex items-center gap-2.5 font-extrabold">
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-black",
            done ? "bg-accent text-on-accent" : "bg-ink text-paper"
          )}
        >
          {done ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : step}
        </span>
        {title}
      </h4>
      <p className="text-sm text-soft">{text}</p>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">{children}</div>
    </div>
  );
}
