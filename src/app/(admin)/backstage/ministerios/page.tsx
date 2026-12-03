import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarCheck, Globe, MessageCircle, Pencil, Plus, UserCog } from "lucide-react";
import { isEditor, getActor } from "@/lib/auth-and-audit";
import { getMinistries, getMinistryLeaderCounts } from "@/lib/queries/ministries";
import { deleteMinistry } from "@/lib/actions/ministries";
import { MinistryIcon } from "@/components/site/MinistryIcon";
import { Panel } from "@/components/admin/Panel";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatCard, StatStrip } from "@/components/admin/ui/StatCard";
import { HowItWorks } from "@/components/admin/ui/HowItWorks";
import { MinistryDialog } from "@/components/admin/MinistryDialog";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { SaveSuccessDialog } from "@/components/admin/SaveSuccessDialog";

export const metadata: Metadata = { title: "Ministérios" };

export default async function MinisteriosPage() {
  const actor = await getActor();
  if (!isEditor(actor)) {
    return <p className="text-soft">Só mídia/admin gerenciam ministérios.</p>;
  }

  const [ministries, leaderCounts] = await Promise.all([getMinistries(), getMinistryLeaderCounts()]);
  const onSite = ministries.filter((m) => m.showOnSite).length;
  const withRoster = ministries.filter((m) => m.hasRoster).length;
  const noLeader = ministries.filter((m) => !leaderCounts.get(m.id)).length;
  const noWhatsapp = ministries.filter((m) => m.showOnSite && !m.whatsapp).length;

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <SaveSuccessDialog messages={{ create: "Ministério criado!", update: "Ministério atualizado!" }} />
      </Suspense>

      <PageHeader title="Ministérios" subtitle="Páginas do site e equipes de voluntários">
        <MinistryDialog
          trigger={
            <span className="flex items-center gap-2">
              <Plus size={18} strokeWidth={2} aria-hidden="true" /> Novo ministério
            </span>
          }
          triggerClassName="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-[15px] font-extrabold text-paper"
        />
      </PageHeader>

      <StatStrip>
        <StatCard tone="green" icon={Globe} value={onSite} of={`/${ministries.length}`} label="aparecem no site" />
        <StatCard tone="teal" icon={CalendarCheck} value={withRoster} label="têm escala de voluntários" />
        <StatCard
          tone={noLeader ? "amber" : "blue"}
          icon={UserCog}
          value={noLeader}
          label="sem líder no painel"
          hint={noLeader ? "dê o papel de líder em Equipe" : "todos têm líder ✓"}
        />
        <StatCard
          tone={noWhatsapp ? "amber" : "blue"}
          icon={MessageCircle}
          value={noWhatsapp}
          label="sem WhatsApp no site"
          hint={noWhatsapp ? "sem o botão “Quero fazer parte”" : "todos com contato ✓"}
        />
      </StatStrip>

      <Panel className="overflow-x-auto p-0">
        {ministries.length === 0 ? (
          <p className="p-8 text-soft">Nenhum ministério cadastrado ainda.</p>
        ) : (
          <table className="w-full text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-xs font-extrabold text-soft uppercase">
                <th className="px-6 py-4">Nome</th>
                <th className="px-6 py-4">Horário</th>
                <th className="px-6 py-4">Onde aparece</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {ministries.map((ministry) => (
                <tr key={ministry.id} className="border-b border-line last:border-0">
                  <td className="px-6 py-4 font-bold">
                    <span className="inline-flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sand">
                        <MinistryIcon ministry={ministry} size={18} />
                      </span>
                      {ministry.name}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-soft">{ministry.schedule ?? "—"}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      {ministry.showOnSite ? (
                        <span className="rounded-full bg-tint-green px-3 py-1 text-xs font-extrabold text-tint-green-ink">Site</span>
                      ) : null}
                      {ministry.hasRoster ? (
                        <span className="rounded-full bg-tint-teal px-3 py-1 text-xs font-extrabold text-tint-teal-ink">Escala</span>
                      ) : null}
                      <span className="rounded-full bg-sand px-3 py-1 text-xs font-extrabold text-soft">
                        {leaderCounts.get(ministry.id) ?? 0} líder{(leaderCounts.get(ministry.id) ?? 0) === 1 ? "" : "es"}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <MinistryDialog
                        ministry={ministry}
                        trigger={
                          <span className="flex items-center gap-2">
                            <Pencil size={16} strokeWidth={2} aria-hidden="true" />
                            Editar
                            <span className="sr-only"> {ministry.name}</span>
                          </span>
                        }
                        triggerClassName="flex min-h-11 items-center rounded-full border-2 border-ink px-4 text-sm font-extrabold whitespace-nowrap"
                      />
                      <DeleteButton
                        itemId={ministry.id}
                        itemTitle={ministry.name}
                        itemLabel="ministério"
                        listHref="/backstage/ministerios"
                        deleteAction={deleteMinistry}
                        variant="compact"
                      />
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
          O mesmo cadastro serve pra duas coisas: a <b>página do ministério no site</b> (etiqueta “Site”) e a{" "}
          <b>equipe de voluntários com escala</b> (etiqueta “Escala”). Kids, por exemplo, tem os dois; Limpeza só tem
          escala; Casais só tem página.
        </p>
        <p>
          Com o <b>WhatsApp do líder</b> preenchido, a página do site mostra o botão “Quero fazer parte”, que abre uma
          conversa com ele.
        </p>
        <p>
          O <b>líder</b> de cada ministério é dado em Equipe (papel “Líder”). Ele vê os voluntários, a escala e as
          inscrições só do ministério dele.
        </p>
      </HowItWorks>
    </div>
  );
}
