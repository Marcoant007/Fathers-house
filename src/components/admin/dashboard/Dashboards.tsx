import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarDays, ClipboardCheck, Users, UserPlus } from "lucide-react";
import { cn } from "cn";
import { Panel } from "@/components/admin/Panel";
import { CopyReminderButton } from "@/components/admin/dashboard/CopyReminderButton";
import {
  answeredLevel,
  functionRisk,
  loadLevel,
  ROSTER_STATUS_LABEL,
  type Level,
  type RosterStatus,
} from "@/lib/dashboard";
import { describeSlot, isPeriodOpen, monthName } from "@/lib/roster-period";
import type { MinistryDashboard, RosterDashboard } from "@/lib/queries/dashboard";

export type DashboardPeriod = { id: string; month: string; closesAt: Date };

const deadlineFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  weekday: "long",
  day: "2-digit",
  month: "2-digit",
});

const TEXT: Record<Level, string> = { danger: "text-danger", warning: "text-warning", ok: "text-soft" };
const BAR: Record<Level, string> = { danger: "bg-danger", warning: "bg-warning", ok: "bg-accent" };
const firstName = (name: string) => name.trim().split(/\s+/)[0];
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const linkButton =
  "inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-line px-5 text-sm font-extrabold hover:border-ink";

function CardTitle({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-lg font-extrabold">{children}</h2>
      {hint ? <p className="text-sm text-soft">{hint}</p> : null}
    </div>
  );
}

export function StatusPill({ status }: { status: RosterStatus }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full border-2 px-3 py-0.5 text-xs font-extrabold whitespace-nowrap",
        status === "published" && "border-accent bg-accent text-on-accent",
        status === "draft" && "border-sand bg-sand text-soft",
        status === "none" && "border-danger text-danger"
      )}
    >
      {ROSTER_STATUS_LABEL[status]}
    </span>
  );
}

function AnsweredRing({ answered, total }: { answered: number; total: number }) {
  const pct = total ? answered / total : 0;
  const c = 2 * Math.PI * 52;
  const level = answeredLevel(answered, total);
  return (
    <div className="relative size-36 shrink-0">
      <svg viewBox="0 0 128 128" className="size-36 -rotate-90" aria-hidden="true">
        <circle cx="64" cy="64" r="52" fill="none" strokeWidth="14" className="stroke-sand" />
        <circle
          cx="64"
          cy="64"
          r="52"
          fill="none"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${pct * c} ${c}`}
          className={level === "danger" ? "stroke-danger" : level === "warning" ? "stroke-warning" : "stroke-accent"}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-black">{Math.round(pct * 100)}%</span>
        <span className="text-xs font-bold text-soft">responderam</span>
      </div>
    </div>
  );
}

function GapsLine({ status, gaps }: { status: RosterStatus; gaps: number | null }) {
  if (status === "none") return <p className="text-sm text-soft">Ninguém escalado ainda.</p>;
  if (!gaps) return <p className="text-sm font-bold text-soft">Todos os dias com gente escalada.</p>;
  return (
    <p className="flex items-center gap-2 text-sm font-extrabold text-danger">
      <AlertTriangle size={16} strokeWidth={2.25} aria-hidden="true" />
      {plural(gaps, "dia com vaga faltando", "dias com vaga faltando")}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Painel de um ministério (líder; Mídia/Admin ao abrir um ministério) */
/* ------------------------------------------------------------------ */

export function MinistryOverview({
  period,
  ministry,
}: {
  period: DashboardPeriod | null;
  ministry: MinistryDashboard | null;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <RosterCard period={period} ministry={ministry} />
        {period && ministry ? <LoadCard ministry={ministry} /> : null}
      </div>
      {period && ministry ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <CriticalDatesCard ministry={ministry} />
          <TeamCard ministry={ministry} />
        </div>
      ) : null}
    </div>
  );
}

function RosterCard({ period, ministry }: { period: DashboardPeriod | null; ministry: MinistryDashboard | null }) {
  if (!period || !ministry) {
    return (
      <Panel className="flex flex-col gap-3">
        <CardTitle>Escala do mês</CardTitle>
        <p className="text-soft">
          Nenhuma escala aberta pro mês que vem. Quando a Mídia abrir, aqui aparece quem já respondeu.
        </p>
      </Panel>
    );
  }
  const open = isPeriodOpen(period);
  const deadline = deadlineFormatter.format(period.closesAt);
  const name = monthName(period.month);
  const shown = ministry.missingPeople.slice(0, 14);

  return (
    <Panel className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <CardTitle hint={open ? `Dá pra responder até ${deadline}` : `Respostas encerradas em ${deadline}`}>
          Escala de {name}
        </CardTitle>
        <StatusPill status={ministry.status} />
      </div>

      <div className="flex flex-wrap items-center gap-6">
        <AnsweredRing answered={ministry.answered} total={ministry.total} />
        <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-3">
          <p className="text-[15px]">
            <b>{ministry.answered}</b> de <b>{ministry.total}</b> da equipe responderam.
          </p>
          {ministry.missing > 0 ? (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-extrabold">Ainda não responderam ({ministry.missing})</p>
              <ul className="flex flex-wrap gap-1.5">
                {shown.map((p) => (
                  <li key={p.id} className="rounded-full bg-sand px-3 py-1 text-sm font-bold">
                    {p.name}
                  </li>
                ))}
                {ministry.missing > shown.length ? (
                  <li className="rounded-full px-3 py-1 text-sm font-bold text-soft">+{ministry.missing - shown.length}</li>
                ) : null}
              </ul>
            </div>
          ) : (
            <p className="text-sm font-bold text-soft">Todo mundo respondeu! 🙌</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <GapsLine status={ministry.status} gaps={ministry.gaps} />
        <div className="flex flex-wrap gap-2">
          {open && ministry.missing > 0 ? (
            <CopyReminderButton
              monthName={name}
              deadline={deadline}
              path={`/escala/${period.month}`}
              missingFirstNames={ministry.missingPeople.map((p) => firstName(p.name))}
            />
          ) : null}
          <Link href={`/backstage/escala?mes=${period.month}&m=${ministry.id}`} className={linkButton}>
            {ministry.status === "none" ? "Montar escala" : "Abrir escala"}
            <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Panel>
  );
}

function LoadCard({ ministry }: { ministry: MinistryDashboard }) {
  const scheduled = ministry.load.filter((p) => p.times > 0);
  const free = ministry.load.length - scheduled.length;
  const max = Math.max(4, ...scheduled.map((p) => p.times));
  const shown = scheduled.slice(0, 8);

  return (
    <Panel className="flex flex-col gap-4">
      <CardTitle hint="Quantas vezes cada um vai servir no mês, somando todos os ministérios">Carga da equipe</CardTitle>
      {shown.length === 0 ? (
        <p className="text-soft">Ninguém escalado ainda. Quando você montar a escala, aparece aqui quem está servindo mais.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {shown.map((p) => {
            const level = loadLevel(p.times);
            return (
              <li key={p.id} className="grid grid-cols-[minmax(0,8rem)_1fr_auto] items-center gap-3 text-sm">
                <span className="truncate font-bold" title={p.name}>
                  {p.name}
                </span>
                <span className="h-2.5 overflow-hidden rounded-full bg-sand">
                  <span className={cn("block h-full rounded-full", BAR[level])} style={{ width: `${(p.times / max) * 100}%` }} />
                </span>
                <span className={cn("font-extrabold whitespace-nowrap", TEXT[level])}>
                  {p.times}x{level === "danger" ? " · demais" : level === "warning" ? " · atenção" : ""}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {shown.length > 0 ? (
        <p className="text-sm text-soft">
          {scheduled.length > shown.length ? `+${scheduled.length - shown.length} escalados · ` : ""}
          {free > 0 ? `${plural(free, "pessoa ainda livre", "pessoas ainda livres")} no mês` : "Todo mundo já tem data"}
        </p>
      ) : null}
    </Panel>
  );
}

function CriticalDatesCard({ ministry }: { ministry: MinistryDashboard }) {
  // Só os dias que ainda vão acontecer: dia que já passou não precisa mais de gente.
  const served = ministry.slots.filter((s) => !s.skipped && s.upcoming);
  const critical = [...served].sort((a, b) => a.yes - b.yes || a.startsAt.getTime() - b.startsAt.getTime()).slice(0, 4);

  return (
    <Panel className="flex flex-col gap-4">
      <CardTitle hint="Os dias com menos gente dizendo que pode servir">Datas mais difíceis</CardTitle>
      {ministry.answered === 0 ? (
        <p className="text-soft">Aparece quando a equipe começar a responder.</p>
      ) : critical.length === 0 ? (
        <p className="text-soft">Não tem mais cultos nem eventos neste mês.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {critical.map((s) => {
            const d = describeSlot(s.startsAt);
            const level: Level = s.yes <= 1 ? "danger" : s.yes === 2 ? "warning" : "ok";
            return (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl border-2 border-line px-4 py-3">
                <span className="flex min-w-0 flex-col">
                  <span className="font-extrabold">
                    {d.day} · {d.time}
                  </span>
                  <span className="text-sm text-soft">{s.label}</span>
                </span>
                <span className={cn("text-sm font-extrabold", TEXT[level])}>
                  {s.yes === 0 ? "ninguém pode" : `${plural(s.yes, "pessoa pode", "pessoas podem")}`}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function TeamCard({ ministry }: { ministry: MinistryDashboard }) {
  const risky = ministry.functions
    .map((f) => ({ ...f, level: functionRisk(f.people) }))
    .filter((f) => f.level !== "ok")
    .sort((a, b) => a.people - b.people)
    .slice(0, 4);

  return (
    <Panel className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-4">
        <Link href={`/backstage/voluntarios?m=${ministry.id}`} className="flex flex-col gap-1 rounded-2xl bg-sand p-4 hover:bg-sand-2">
          <span className="flex items-center gap-2 text-xs font-extrabold text-soft uppercase">
            <Users size={14} strokeWidth={2.5} aria-hidden="true" /> Equipe
          </span>
          <span className="text-3xl font-black">{ministry.total}</span>
          <span className="text-sm text-soft">ativos</span>
        </Link>
        <Link href={`/backstage/voluntarios?m=${ministry.id}`} className="flex flex-col gap-1 rounded-2xl bg-sand p-4 hover:bg-sand-2">
          <span className="flex items-center gap-2 text-xs font-extrabold text-soft uppercase">
            <UserPlus size={14} strokeWidth={2.5} aria-hidden="true" /> Querem entrar
          </span>
          <span className={cn("text-3xl font-black", ministry.interested > 0 && "text-warning")}>{ministry.interested}</span>
          <span className="text-sm text-soft">{ministry.interested > 0 ? "esperando contato" : "ninguém esperando"}</span>
        </Link>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-extrabold">Funções com pouca gente</p>
        {risky.length === 0 ? (
          <p className="text-sm text-soft">
            {ministry.functions.length === 0 ? "O ministério ainda não tem funções cadastradas." : "Todas as funções têm 3 pessoas ou mais."}
          </p>
        ) : (
          <ul className="flex flex-col gap-1 text-sm">
            {risky.map((f) => (
              <li key={f.id}>
                <b>{f.name}</b> —{" "}
                <b className={TEXT[f.level]}>{f.people === 0 ? "ninguém faz" : f.people === 1 ? "só 1 pessoa faz" : "só 2 pessoas fazem"}</b>
              </li>
            ))}
            <li className="text-soft">Bom pra pensar em quem treinar.</li>
          </ul>
        )}
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Painel da Mídia / Admin: todos os ministérios                       */
/* ------------------------------------------------------------------ */

const STATUS_ORDER: Record<RosterStatus, number> = { none: 0, draft: 1, published: 2 };

export function MidiaOverview({
  period,
  data,
  pending,
  children,
}: {
  period: DashboardPeriod | null;
  data: RosterDashboard | null;
  pending: { events: number; announcements: number };
  children: React.ReactNode;
}) {
  const waiting = pending.events + pending.announcements;
  const name = period ? monthName(period.month) : null;
  const rows = data
    ? [...data.perMinistry]
        .filter((m) => m.total > 0)
        .sort(
          (a, b) =>
            // Quem tem prioridade na escala monta primeiro: aparece em cima.
            Number(b.priority) - Number(a.priority) ||
            STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
            a.answered / Math.max(a.total, 1) - b.answered / Math.max(b.total, 1)
        )
    : [];
  const published = rows.filter((r) => r.status === "published").length;
  const gaps = rows.reduce((sum, r) => sum + (r.gaps ?? 0), 0);
  const pct = data && data.team.total ? Math.round((data.team.answered / data.team.total) * 100) : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 md:grid-cols-3">
        <Panel className={cn("flex flex-col gap-2", waiting > 0 && "border-2 border-warning")}>
          <p className={cn("flex items-center gap-2 text-xs font-extrabold uppercase", waiting > 0 ? "text-warning" : "text-soft")}>
            <ClipboardCheck size={14} strokeWidth={2.5} aria-hidden="true" /> Esperando sua aprovação
          </p>
          {waiting > 0 ? (
            <>
              <p className="text-[15px]">
                {[pending.events ? plural(pending.events, "evento", "eventos") : null, pending.announcements ? plural(pending.announcements, "aviso", "avisos") : null]
                  .filter(Boolean)
                  .join(" e ")}{" "}
                enviados por líderes
              </p>
              <div className="flex flex-wrap gap-2">
                {pending.events ? (
                  <Link href="/backstage/eventos?status=PENDING" className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-sm font-extrabold text-paper">
                    Revisar eventos
                  </Link>
                ) : null}
                {pending.announcements ? (
                  <Link href="/backstage/avisos?status=PENDING" className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-sm font-extrabold text-paper">
                    Revisar avisos
                  </Link>
                ) : null}
              </div>
            </>
          ) : (
            <p className="text-[15px] text-soft">Nada esperando. Tudo em dia!</p>
          )}
        </Panel>
        <Panel className="flex flex-col gap-1">
          <p className="flex items-center gap-2 text-xs font-extrabold text-soft uppercase">
            <CalendarDays size={14} strokeWidth={2.5} aria-hidden="true" /> {name ? `Respostas de ${name}` : "Respostas da escala"}
          </p>
          {data ? (
            <>
              <p className="text-4xl font-black">{pct}%</p>
              <p className="text-sm text-soft">
                {data.team.answered} de {data.team.total} voluntários
                {period ? ` · prazo ${deadlineFormatter.format(period.closesAt)}` : ""}
              </p>
            </>
          ) : (
            <p className="text-sm text-soft">Nenhuma escala aberta pro mês que vem.</p>
          )}
        </Panel>
        <Panel className="flex flex-col gap-1">
          <p className="text-xs font-extrabold text-soft uppercase">Escalas publicadas</p>
          {data ? (
            <>
              <p className="text-4xl font-black">
                {published} de {rows.length}
              </p>
              <p className="text-sm text-soft">ministérios{gaps > 0 ? ` · ${plural(gaps, "dia", "dias")} com vaga faltando` : ""}</p>
            </>
          ) : (
            <p className="text-sm text-soft">—</p>
          )}
        </Panel>
      </div>

      {children}

      {data && period ? (
        <Panel className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-extrabold">Escala de {name} por ministério</h2>
            <p className="text-sm text-soft">quem tem prioridade vem em cima; depois, quem está mais atrasado</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs font-extrabold text-soft uppercase">
                  <th scope="col" className="px-3 py-2.5">Ministério</th>
                  <th scope="col" className="px-3 py-2.5">Responderam</th>
                  <th scope="col" className="px-3 py-2.5">Escala</th>
                  <th scope="col" className="px-3 py-2.5">Vagas faltando</th>
                  <th scope="col" className="px-3 py-2.5">
                    <span className="sr-only">Abrir</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const level = answeredLevel(r.answered, r.total);
                  return (
                    <tr key={r.id} className="border-b border-line last:border-0">
                      <th scope="row" className="px-3 py-2.5 font-extrabold">
                        <span className="flex flex-wrap items-center gap-2">
                          {r.name}
                          {r.priority ? (
                            <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-extrabold text-paper">Monta primeiro</span>
                          ) : null}
                        </span>
                      </th>
                      <td className="px-3 py-2.5">
                        <span className="flex items-center gap-3">
                          <span className="h-2.5 w-28 overflow-hidden rounded-full bg-sand">
                            <span className={cn("block h-full rounded-full", BAR[level])} style={{ width: `${(r.answered / r.total) * 100}%` }} />
                          </span>
                          <span className="font-bold whitespace-nowrap text-soft">
                            {r.answered} de {r.total}
                          </span>
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusPill status={r.status} />
                      </td>
                      <td className={cn("px-3 py-2.5 font-extrabold", r.gaps ? "text-danger" : "text-soft")}>
                        {r.gaps === null ? "—" : r.gaps === 0 ? "Completo" : plural(r.gaps, "dia", "dias")}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        <Link href={`/backstage?m=${r.id}`} className="inline-flex min-h-11 items-center rounded-full border-2 border-line px-4 text-xs font-extrabold hover:border-ink">
                          Ver painel
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {data && data.crossMinistry.length > 0 ? (
        <Panel className="flex flex-col gap-4">
          <CardTitle hint={`Somando todas as escalas de ${name}. Nenhum líder sozinho enxerga isso.`}>Servindo em vários ministérios</CardTitle>
          <ul className="grid gap-2 lg:grid-cols-2">
            {data.crossMinistry.slice(0, 8).map((p) => {
              const level = loadLevel(p.times);
              return (
                <li
                  key={p.id}
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl border-2 px-4 py-3",
                    level === "danger" ? "border-danger bg-danger/5" : level === "warning" ? "border-warning bg-warning/5" : "border-line"
                  )}
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="font-extrabold">{p.name}</span>
                    <span className="text-sm text-soft">{p.ministries.join(" · ")}</span>
                  </span>
                  <span className={cn("text-sm font-extrabold whitespace-nowrap", TEXT[level])}>
                    {p.times}x em {name}
                    {level === "danger" ? " · demais" : level === "warning" ? " · atenção" : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}
    </div>
  );
}
