import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Pencil, Plus, Users } from "lucide-react";
import { redirect } from "next/navigation";
import { getActor, isEditor, canWriteContent } from "@/lib/auth-and-audit";
import { getAdminEvents } from "@/lib/queries/events";
import { Panel } from "@/components/admin/Panel";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { HowItWorks } from "@/components/admin/ui/HowItWorks";
import { StatusCards, countStatuses } from "@/components/admin/ui/StatusCards";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { SaveSuccessDialog } from "@/components/admin/SaveSuccessDialog";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { deleteEvent } from "@/lib/actions/events";
import { formatEventMoment } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { canSeeRegistrations } from "@/lib/registrations";
import type { ContentStatus } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Eventos" };

const STATUSES: ContentStatus[] = ["DRAFT", "PENDING", "PUBLISHED"];
const isContentStatus = (v: unknown): v is ContentStatus => STATUSES.includes(v as ContentStatus);

/** "Agora" uma vez por requisição (fora do render, pra regra de pureza do React). */
function renderedAt() {
  return Date.now();
}

export default async function EventosPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const actor = await getActor();
  if (!canWriteContent(actor)) redirect("/backstage");
  const statusFilter = isContentStatus(status) ? status : undefined;
  const allEvents = await getAdminEvents(actor);
  const events = statusFilter ? allEvents.filter((e) => e.status === statusFilter) : allEvents;
  const counts = countStatuses(allEvents);
  const now = renderedAt();
  const upcoming = allEvents.filter(
    (e) => e.status === "PUBLISHED" && e.startsAt.getTime() > now && e.startsAt.getTime() < now + 30 * 86_400_000
  ).length;
  const editor = isEditor(actor);

  // Quantos inscritos (confirmados) e quantos a equipe ainda não viu, por evento com formulário do site.
  const withForm = events.filter((e) => e.registrationMode === "INTERNAL" && canSeeRegistrations(actor, e.ministryId));
  const [confirmedCounts, unseenCounts] = withForm.length
    ? await Promise.all([
        prisma.eventRegistration.groupBy({
          by: ["eventId"],
          where: { eventId: { in: withForm.map((e) => e.id) }, status: "CONFIRMED" },
          _count: { _all: true },
        }),
        prisma.eventRegistration.groupBy({
          by: ["eventId"],
          where: { eventId: { in: withForm.map((e) => e.id) }, status: "CONFIRMED", seenAt: null },
          _count: { _all: true },
        }),
      ])
    : [[], []];
  const registrations = new Map(
    withForm.map((e) => [
      e.id,
      {
        total: confirmedCounts.find((c) => c.eventId === e.id)?._count._all ?? 0,
        unseen: unseenCounts.find((c) => c.eventId === e.id)?._count._all ?? 0,
      },
    ])
  );

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <SaveSuccessDialog messages={{ publish: "Evento publicado!", draft: "Rascunho salvo!", submit: "Enviado para aprovação!" }} />
      </Suspense>

      <PageHeader title="Eventos" subtitle="O que aparece na Agenda do site">
        <Link
          href="/backstage/eventos/novo"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-extrabold text-paper"
        >
          <Plus size={18} strokeWidth={2.25} aria-hidden="true" /> Novo evento
        </Link>
      </PageHeader>

      <StatusCards basePath="/backstage/eventos" counts={counts} current={statusFilter} publishedHint={upcoming > 0 ? `${upcoming} nos próximos 30 dias` : undefined} />

      <Panel className="overflow-x-auto p-0">
        {events.length === 0 ? (
          <p className="p-8 text-soft">Nenhum evento por aqui ainda.</p>
        ) : (
          <table className="w-full text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-xs font-extrabold text-soft uppercase">
                <th className="px-6 py-4">Título</th>
                <th className="px-6 py-4">Quando</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Ministério</th>
                <th className="px-6 py-4">Autor</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => {
                const regs = registrations.get(event.id);
                return (
                <tr key={event.id} className="border-b border-line last:border-0">
                  <td className="px-6 py-4">
                    <Link href={`/backstage/eventos/${event.id}`} className="font-bold hover:text-soft">
                      {event.title}
                    </Link>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-soft">{formatEventMoment(event.startsAt)}</td>
                  <td className="px-6 py-4">
                    <StatusBadge status={event.status} />
                  </td>
                  <td className="px-6 py-4 text-soft">{event.ministry?.name ?? "—"}</td>
                  <td className="px-6 py-4 text-soft">{event.createdBy?.name ?? "—"}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/backstage/eventos/${event.id}`}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-line px-4 text-sm font-extrabold whitespace-nowrap hover:border-ink"
                      >
                        <Pencil size={16} strokeWidth={2} aria-hidden="true" /> Editar
                        <span className="sr-only"> {event.title}</span>
                      </Link>
                      {regs ? (
                        <Link
                          href={`/backstage/inscricoes/${event.id}`}
                          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-extrabold whitespace-nowrap text-paper"
                        >
                          <Users size={16} strokeWidth={2} aria-hidden="true" /> Inscritos ({regs.total})
                          <span className="sr-only"> de {event.title}</span>
                          {regs.unseen > 0 ? (
                            <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-on-accent">
                              {regs.unseen} {regs.unseen === 1 ? "nova" : "novas"}
                            </span>
                          ) : null}
                        </Link>
                      ) : null}
                      {editor ? (
                        <DeleteButton
                          itemId={event.id}
                          itemTitle={event.title}
                          itemLabel="evento"
                          listHref="/backstage/eventos"
                          deleteAction={deleteEvent}
                          variant="compact"
                        />
                      ) : null}
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Panel>

      <HowItWorks>
        <p>
          <b>Rascunho</b> fica só no painel. <b>Aguardando aprovação</b> é o que um líder enviou: a Mídia confere, publica
          ou devolve com um comentário. <b>Publicado</b> aparece na Agenda do site (e na Home, se estiver destacado).
        </p>
        <p>
          Eventos com formulário de inscrição do site têm o botão <b>Inscritos</b>. Evento publicado também entra sozinho
          na escala do mês dos ministérios.
        </p>
      </HowItWorks>
    </div>
  );
}
