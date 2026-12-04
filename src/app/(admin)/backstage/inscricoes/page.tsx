import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, ClipboardList, Download, Gauge, Users } from "lucide-react";
import { getActor, isEditor } from "@/lib/auth-and-audit";
import {
  currentMonth,
  getRegistrationEventsForMonth,
  isMonth,
  monthLabel,
  purgeExpiredRegistrations,
} from "@/lib/registrations";
import { formatEventMoment } from "@/lib/format";
import { RETENTION_DAYS } from "@/lib/registration-rules";
import { Panel } from "@/components/admin/Panel";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatCard, StatStrip } from "@/components/admin/ui/StatCard";
import { HowItWorks } from "@/components/admin/ui/HowItWorks";

export const metadata: Metadata = { title: "Inscrições" };

function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

async function nextManagedMonth(managed: { eventId: string }[]): Promise<string> {
  const events = await prisma.event.findMany({
    where: { id: { in: managed.map((m) => m.eventId) } },
    select: { startsAt: true, endsAt: true },
    orderBy: { startsAt: "asc" },
  });
  const now = new Date();
  const next = events.find((e) => e.endsAt >= now) ?? events.at(-1);
  return next ? currentMonth(next.startsAt) : currentMonth();
}

export default async function InscricoesPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const actor = await getActor();
  const onlyEvents = actor.roles.length === 0 && actor.managedEvents.length > 0;
  if (!isEditor(actor) && !actor.roles.some((r) => r.role === "LIDER") && !onlyEvents) {
    return <p className="text-soft">Só mídia/admin, líderes de ministério e quem cuida de um evento veem as inscrições.</p>;
  }

  const { mes } = await searchParams;
  // Quem só cuida de evento(s) abre direto no mês do próximo evento dele.
  const month = isMonth(mes) ? mes : onlyEvents ? await nextManagedMonth(actor.managedEvents) : currentMonth();
  await purgeExpiredRegistrations();
  const rows = await getRegistrationEventsForMonth(actor, month);
  const totalRegistrations = rows.reduce((sum, r) => sum + r.registrations, 0);
  const totalUnseen = rows.reduce((sum, r) => sum + r.unseen, 0);
  const totalPeople = rows.reduce((sum, r) => sum + r.people, 0);
  const almostFull = rows.filter((r) => r.event.capacity && r.people >= r.event.capacity * 0.8).length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Inscrições" subtitle="Eventos com formulário de inscrição do site">
        {rows.length > 0 ? (
          <a
            href={`/backstage/inscricoes/exportar?mes=${month}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-extrabold text-paper"
          >
            <Download size={18} strokeWidth={2} aria-hidden="true" /> Baixar planilha do mês
          </a>
        ) : null}
      </PageHeader>

      <nav aria-label="Mês" className="flex items-center gap-2">
        <Link
          href={`/backstage/inscricoes?mes=${shiftMonth(month, -1)}`}
          aria-label="Mês anterior"
          className="flex size-11 items-center justify-center rounded-xl bg-card hover:bg-sand-2"
        >
          <ChevronLeft size={20} strokeWidth={2} aria-hidden="true" />
        </Link>
        <p className="min-w-48 text-center text-lg font-extrabold">{monthLabel(month)}</p>
        <Link
          href={`/backstage/inscricoes?mes=${shiftMonth(month, 1)}`}
          aria-label="Próximo mês"
          className="flex size-11 items-center justify-center rounded-xl bg-card hover:bg-sand-2"
        >
          <ChevronRight size={20} strokeWidth={2} aria-hidden="true" />
        </Link>
        {month !== currentMonth() ? (
          <Link href="/backstage/inscricoes" className="ml-2 text-sm font-bold text-soft underline">
            Mês atual
          </Link>
        ) : null}
      </nav>

      <StatStrip>
        <StatCard tone="blue" icon={CalendarDays} value={rows.length} label={rows.length === 1 ? "evento com inscrição" : "eventos com inscrição"} />
        <StatCard
          tone="green"
          icon={ClipboardList}
          value={totalRegistrations}
          label={totalRegistrations === 1 ? "inscrição" : "inscrições"}
          hint={totalUnseen > 0 ? `${totalUnseen} ${totalUnseen === 1 ? "nova" : "novas"} pra ver` : undefined}
        />
        <StatCard tone="teal" icon={Users} value={totalPeople} label="pessoas no total" hint="contando quem vem junto" />
        <StatCard
          tone={almostFull > 0 ? "amber" : "neutral"}
          icon={Gauge}
          value={almostFull}
          label="quase lotados"
          hint={almostFull > 0 ? "80% das vagas ou mais" : "nenhum perto de lotar"}
        />
      </StatStrip>

      <Panel className="overflow-x-auto p-0">
        {rows.length === 0 ? (
          <p className="p-8 text-soft">
            Nenhum evento com formulário de inscrição neste mês.
          </p>
        ) : (
          <table className="w-full text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-xs font-extrabold text-soft uppercase">
                <th className="px-6 py-4">Evento</th>
                <th className="hidden px-6 py-4 md:table-cell">Data</th>
                <th className="px-6 py-4">Inscrições</th>
                <th className="px-6 py-4">Pessoas / vagas</th>
                <th className="px-6 py-4">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ event, registrations, people, unseen }) => (
                <tr key={event.id} className="border-b border-line last:border-0">
                  <td className="px-6 py-4">
                    <Link href={`/backstage/inscricoes/${event.id}`} className="font-bold hover:underline">
                      {event.title}
                    </Link>
                    {event.ministry ? <p className="text-sm text-soft">{event.ministry.name}</p> : null}
                  </td>
                  <td className="hidden px-6 py-4 text-soft md:table-cell">{formatEventMoment(event.startsAt)}</td>
                  <td className="px-6 py-4">
                    <span className="font-bold">{registrations}</span>
                    {unseen > 0 ? (
                      <span className="ml-2 rounded-full bg-tint-green px-2.5 py-0.5 text-xs font-extrabold text-tint-green-ink">
                        {unseen} {unseen === 1 ? "nova" : "novas"}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-6 py-4 text-soft">
                    {people}
                    {event.capacity ? ` / ${event.capacity}` : " (sem limite)"}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      href={`/backstage/inscricoes/${event.id}`}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-extrabold whitespace-nowrap text-paper hover:bg-ink-2"
                    >
                      <Users size={16} strokeWidth={2} aria-hidden="true" />
                      Ver inscritos
                      <span className="sr-only"> de {event.title}</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <HowItWorks>
        <p>
          Aqui aparecem os eventos do mês que usam o <b>formulário de inscrição do site</b>. Pra ativar num evento, abra o
          evento em Eventos e escolha “Formulário do site” na parte Inscrições.
        </p>
        <p>
          Os dados de quem se inscreveu são apagados sozinhos {RETENTION_DAYS} dias depois do evento (LGPD). Baixe a
          planilha antes, se precisar guardar.
        </p>
      </HowItWorks>
    </div>
  );
}
