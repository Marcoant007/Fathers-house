import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getActor, describeRoles, isEditor } from "@/lib/auth-and-audit";
import { Panel } from "@/components/admin/Panel";
import { WaitingForAccess } from "@/components/admin/WaitingForAccess";
import { MinistryPicker } from "@/components/admin/MinistryPicker";
import { BirthdaysPanel } from "@/components/admin/BirthdaysPanel";
import { MidiaOverview, MinistryOverview } from "@/components/admin/dashboard/Dashboards";
import { SiteAnalytics } from "@/components/admin/dashboard/SiteAnalytics";
import { getUpcomingEvents } from "@/lib/queries/events";
import { getRosterMinistries, getUpcomingBirthdays } from "@/lib/queries/volunteers";
import { getRosterPeriods } from "@/lib/queries/roster";
import { getPendingApprovals, getRosterDashboard } from "@/lib/queries/dashboard";
import { pickDashboardPeriod } from "@/lib/dashboard";
import { addMonths, currentMonth, monthName } from "@/lib/roster-period";
import { formatEventMoment } from "@/lib/format";

export const metadata: Metadata = { title: "Painel" };

/**
 * Visão geral (FA-37). Líder: o painel do próprio ministério (escolhe qual, se
 * lidera mais de um). Mídia/Admin: todos os ministérios, e o painel de um
 * ministério ao escolher na lista (?m=). Tudo só leitura.
 */
export default async function AdminHomePage({ searchParams }: { searchParams: Promise<{ m?: string; dias?: string; hoje?: string }> }) {
  const actor = await getActor();
  // Sem papel, só cuidando das inscrições de algum evento: a "casa" dele é Inscrições.
  if (actor.roles.length === 0 && actor.managedEvents.length > 0) redirect("/backstage/inscricoes");
  if (actor.roles.length === 0) return <WaitingForAccess />;

  const manager = isEditor(actor);
  const { m, dias, hoje } = await searchParams;
  const analyticsDays = dias === "7" ? 7 : dias === "90" ? 90 : dias === "30" ? 30 : 28;
  const includeToday = hoje === "1";
  const [ministries, periods, upcoming] = await Promise.all([
    getRosterMinistries(actor),
    getRosterPeriods(),
    getUpcomingEvents(5),
  ]);
  const period = pickDashboardPeriod(periods);
  const nextMonth = addMonths(currentMonth(), 1);
  // Lembrete pra Mídia/Admin: o mês que vem ainda não tem escala aberta.
  const nextMissing = manager && !periods.some((p) => p.month === nextMonth);
  // Mídia/Admin: um ministério só quando escolhe; líder: sempre um (o escolhido ou o primeiro).
  const focus = ministries.find((x) => x.id === m) ?? (manager ? null : (ministries[0] ?? null));
  const seesTeams = manager || ministries.length > 0;

  const [dashboard, birthdays, pending] = await Promise.all([
    period && (focus || manager) && ministries.length > 0
      ? getRosterDashboard(period, focus ? [focus] : ministries)
      : Promise.resolve(null),
    seesTeams ? getUpcomingBirthdays(actor, { ministryId: focus?.id }) : Promise.resolve([]),
    manager && !focus ? getPendingApprovals() : Promise.resolve(null),
  ]);

  const pickerOptions = [
    ...(manager ? [{ id: "", name: "Todos os ministérios", href: "/backstage" }] : []),
    ...ministries.map((x) => ({ id: x.id, name: x.name, href: `/backstage?m=${x.id}` })),
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Olá, {actor.name.split(" ")[0]}</h1>
          <p className="text-soft">
            {describeRoles(actor)}
            {focus ? ` · vendo ${focus.name}` : manager ? " · todos os ministérios" : ""}
          </p>
        </div>
        {pickerOptions.length > 1 ? <MinistryPicker options={pickerOptions} value={focus?.id ?? ""} /> : null}
      </div>

      {manager && focus ? (
        <Link href="/backstage" className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-extrabold underline-offset-4 hover:underline">
          <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" /> Voltar pra visão de todos os ministérios
        </Link>
      ) : null}

      {nextMissing ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-warning bg-card px-6 py-4">
          <p className="text-[15px]">
            <b>A escala de {monthName(nextMonth)} ainda não foi aberta.</b>{" "}
            <span className="text-soft">Abra pra equipe começar a responder.</span>
          </p>
          <Link href="/backstage/escala" className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-sm font-extrabold text-paper">
            Ir pra Escala
          </Link>
        </div>
      ) : null}

      {manager && !focus ? (
        <MidiaOverview period={period} data={dashboard} pending={pending ?? { events: 0, announcements: 0 }}>
          <Suspense key={`${analyticsDays}:${includeToday}`} fallback={<Panel role="status">Carregando dados do site…</Panel>}>
            <SiteAnalytics actor={actor} days={analyticsDays} includeToday={includeToday} />
          </Suspense>
        </MidiaOverview>
      ) : focus ? (
        <MinistryOverview period={period} ministry={dashboard?.perMinistry[0] ?? null} />
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        {seesTeams ? (
          <BirthdaysPanel people={birthdays} showMinistries={!focus && (manager || ministries.length > 1)} />
        ) : null}

        <Panel className="flex flex-col gap-4 self-start">
          <h2 className="text-lg font-extrabold">Próximos eventos</h2>
          {upcoming.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {upcoming.map((event) => (
                <li key={event.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[15px]">
                  <span className="font-bold">{event.title}</span>
                  <span className="text-soft">{formatEventMoment(event.startsAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-soft">Nenhum evento publicado por enquanto.</p>
          )}
        </Panel>
      </div>
    </div>
  );
}
