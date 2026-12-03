import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { redirect } from "next/navigation";
import { getActor, isEditor, canWriteContent } from "@/lib/auth-and-audit";
import { getAdminAnnouncements } from "@/lib/queries/announcements";
import { deleteAnnouncement } from "@/lib/actions/announcements";
import { Panel } from "@/components/admin/Panel";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { HowItWorks } from "@/components/admin/ui/HowItWorks";
import { StatusCards, countStatuses } from "@/components/admin/ui/StatusCards";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { SaveSuccessDialog } from "@/components/admin/SaveSuccessDialog";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { formatRelative } from "@/lib/format";
import type { ContentStatus } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Avisos" };

const STATUSES: ContentStatus[] = ["DRAFT", "PENDING", "PUBLISHED"];
const isContentStatus = (v: unknown): v is ContentStatus => STATUSES.includes(v as ContentStatus);

/** "Agora" uma vez por requisição (fora do render, pra regra de pureza do React). */
function renderedAt() {
  return Date.now();
}

export default async function AvisosPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const actor = await getActor();
  if (!canWriteContent(actor)) redirect("/backstage");
  const statusFilter = isContentStatus(status) ? status : undefined;
  const all = await getAdminAnnouncements(actor);
  const announcements = statusFilter ? all.filter((a) => a.status === statusFilter) : all;
  const counts = countStatuses(all);
  const now = renderedAt();
  const live = all.filter(
    (a) =>
      a.status === "PUBLISHED" &&
      a.publishAt.getTime() <= now &&
      (!a.unpublishAt || a.unpublishAt.getTime() > now)
  ).length;
  const editor = isEditor(actor);

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <SaveSuccessDialog messages={{ publish: "Aviso publicado!", draft: "Rascunho salvo!", submit: "Enviado para aprovação!" }} />
      </Suspense>

      <PageHeader title="Avisos" subtitle="O mural de avisos do site">
        <Link
          href="/backstage/avisos/novo"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-extrabold text-paper"
        >
          <Plus size={18} strokeWidth={2.25} aria-hidden="true" /> Novo aviso
        </Link>
      </PageHeader>

      <StatusCards basePath="/backstage/avisos" counts={counts} current={statusFilter} publishedHint={live > 0 ? `${live} no mural agora` : undefined} />

      <Panel className="overflow-x-auto p-0">
        {announcements.length === 0 ? (
          <p className="p-8 text-soft">Nenhum aviso por aqui ainda.</p>
        ) : (
          <table className="w-full text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-xs font-extrabold text-soft uppercase">
                <th className="px-6 py-4">Título</th>
                <th className="px-6 py-4">Publica em</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Ministério</th>
                <th className="px-6 py-4">Autor</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {announcements.map((announcement) => (
                <tr key={announcement.id} className="border-b border-line last:border-0">
                  <td className="px-6 py-4">
                    <Link href={`/backstage/avisos/${announcement.id}`} className="font-bold hover:text-soft">
                      {announcement.title}
                    </Link>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-soft">{formatRelative(announcement.publishAt)}</td>
                  <td className="px-6 py-4">
                    <StatusBadge status={announcement.status} />
                  </td>
                  <td className="px-6 py-4 text-soft">{announcement.ministry?.name ?? "—"}</td>
                  <td className="px-6 py-4 text-soft">{announcement.createdBy?.name ?? "—"}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/backstage/avisos/${announcement.id}`}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-line px-4 text-sm font-extrabold whitespace-nowrap hover:border-ink"
                      >
                        <Pencil size={16} strokeWidth={2} aria-hidden="true" /> Editar
                        <span className="sr-only"> {announcement.title}</span>
                      </Link>
                      {editor ? (
                        <DeleteButton
                          itemId={announcement.id}
                          itemTitle={announcement.title}
                          itemLabel="aviso"
                          listHref="/backstage/avisos"
                          deleteAction={deleteAnnouncement}
                          variant="compact"
                        />
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <HowItWorks>
        <p>
          <b>Rascunho</b> fica só no painel. <b>Aguardando aprovação</b> é o que um líder enviou: a Mídia confere, publica
          ou devolve com um comentário. <b>Publicado</b> aparece no mural de avisos do site a partir da data marcada, e sai
          sozinho na data de saída (se tiver uma).
        </p>
      </HowItWorks>
    </div>
  );
}
