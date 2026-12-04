import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatEventMoment } from "@/lib/format";
import { Suspense } from "react";
import { Hourglass, MonitorSmartphone, Settings, UserCog, UserPlus, Users } from "lucide-react";
import { getActor, hasRole } from "@/lib/auth-and-audit";
import { getStaffMembers } from "@/lib/queries/staff";
import { getMinistries } from "@/lib/queries/ministries";
import { getSiteSettings } from "@/lib/queries/site-settings";
import { Panel } from "@/components/admin/Panel";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatCard, StatStrip } from "@/components/admin/ui/StatCard";
import { HowItWorks } from "@/components/admin/ui/HowItWorks";
import { InviteMemberDialog } from "@/components/admin/InviteMemberDialog";
import { StaffRolesDialog } from "@/components/admin/StaffRolesDialog";
import { ToggleActiveButton } from "@/components/admin/ToggleActiveButton";
import { PanelTokenCard } from "@/components/admin/PanelTokenCard";
import { SaveSuccessDialog } from "@/components/admin/SaveSuccessDialog";

export const metadata: Metadata = { title: "Equipe" };

const ROLE_LABELS = { ADMIN: "Admin", MIDIA: "Mídia", LIDER: "Líder" } as const;

export default async function EquipePage() {
  const actor = await getActor();
  if (!hasRole(actor, "ADMIN")) {
    return <p className="text-soft">Só admins gerenciam a equipe.</p>;
  }

  const [members, ministries, settings, registrationEvents] = await Promise.all([
    getStaffMembers(),
    getMinistries(),
    getSiteSettings(),
    // Eventos com inscrição pelo site que ainda não acabaram (convite "só cuida das inscrições").
    prisma.event.findMany({
      where: { registrationMode: "INTERNAL", endsAt: { gte: new Date() } },
      select: { id: true, title: true, startsAt: true },
      orderBy: { startsAt: "asc" },
    }),
  ]);
  const inviteEvents = registrationEvents.map((e) => ({ id: e.id, title: e.title, when: formatEventMoment(e.startsAt) }));

  const active = members.filter((m) => m.active);
  const inactive = members.length - active.length;
  const editors = active.filter((m) => m.roles.some((r) => r.role === "ADMIN" || r.role === "MIDIA")).length;
  const leaders = active.filter((m) => m.roles.some((r) => r.role === "LIDER")).length;
  const noRole = active.filter((m) => m.roles.length === 0 && m.managedEvents.length === 0).length;

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <SaveSuccessDialog
          messages={{ invite: "Convite enviado!", role: "Papel concedido!", active: "Acesso reativado!" }}
        />
      </Suspense>

      <PageHeader title="Equipe" subtitle="Quem entra no painel e o que cada um vê">
        <InviteMemberDialog
          ministries={ministries}
          events={inviteEvents}
          trigger={
            <span className="flex items-center gap-2">
              <UserPlus size={18} strokeWidth={2} aria-hidden="true" /> Convidar
            </span>
          }
          triggerClassName="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-[15px] font-extrabold text-paper"
        />
      </PageHeader>

      <StatStrip>
        <StatCard tone="green" icon={Users} value={active.length} label={active.length === 1 ? "pessoa com acesso" : "pessoas com acesso"} hint={inactive ? `${inactive} desativada${inactive === 1 ? "" : "s"}` : undefined} />
        <StatCard tone="teal" icon={MonitorSmartphone} value={editors} label="Admin ou Mídia" hint="cuidam do site" />
        <StatCard tone="blue" icon={UserCog} value={leaders} label={leaders === 1 ? "líder de ministério" : "líderes de ministério"} />
        <StatCard
          tone={noRole ? "amber" : "neutral"}
          icon={Hourglass}
          value={noRole}
          label="esperando papel"
          hint={noRole ? "entraram, mas ainda não veem nada" : "ninguém esperando ✓"}
        />
      </StatStrip>

      <Panel className="overflow-x-auto p-0">
        {members.length === 0 ? (
          <p className="p-8 text-soft">Nenhuma pessoa na equipe ainda.</p>
        ) : (
          <table className="w-full text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-xs font-extrabold text-soft uppercase">
                <th className="px-6 py-4">Nome</th>
                <th className="px-6 py-4">E-mail</th>
                <th className="px-6 py-4">Papéis</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id} className={`border-b border-line last:border-0 ${!member.active ? "opacity-50" : ""}`}>
                  <td className="px-6 py-4 font-bold">
                    {member.name}
                    {member.id === actor.id ? <span className="ml-2 text-xs font-bold text-soft">(você)</span> : null}
                  </td>
                  <td className="px-6 py-4 text-soft">{member.email}</td>
                  <td className="px-6 py-4">
                    {member.roles.length === 0 && member.managedEvents.length === 0 ? (
                      <span className="text-soft">Sem papel</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {member.roles.map((role) => (
                          <span key={role.id} className="rounded-full bg-sand px-3 py-1 text-xs font-extrabold text-ink">
                            {ROLE_LABELS[role.role]}
                            {role.ministry ? ` · ${role.ministry.name}` : ""}
                          </span>
                        ))}
                        {member.managedEvents.map((m) => (
                          <Link
                            key={m.eventId}
                            href={`/backstage/inscricoes/${m.eventId}`}
                            className="rounded-full bg-tint-teal px-3 py-1 text-xs font-extrabold text-tint-teal-ink underline-offset-2 hover:underline"
                          >
                            Inscrições · {m.event.title}
                          </Link>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-soft">{member.active ? "Ativo" : "Desativado"}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <StaffRolesDialog
                        staffMemberId={member.id}
                        staffName={member.name}
                        roles={member.roles}
                        ministries={ministries}
                        events={inviteEvents}
                        managedEvents={member.managedEvents}
                        trigger={
                          <span className="flex items-center gap-2">
                            <Settings size={16} strokeWidth={2} aria-hidden="true" /> Mudar papéis
                          </span>
                        }
                        triggerClassName="flex min-h-11 items-center rounded-full border-2 border-line px-4 text-sm font-extrabold text-ink hover:border-ink"
                      />
                      <ToggleActiveButton
                        staffMemberId={member.id}
                        staffName={member.name}
                        active={member.active}
                        isSelf={member.id === actor.id}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <PanelTokenCard setAt={settings.panelAccessTokenSetAt} />

      <HowItWorks title="O que cada papel vê no painel?">
        <dl className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {PROFILES.map((profile) => (
            <div key={profile.role} className="flex flex-col gap-1.5 rounded-xl bg-sand p-4">
              <dt className="font-extrabold text-ink">{profile.role}</dt>
              <dd>{profile.text}</dd>
            </div>
          ))}
        </dl>
        <p>
          Uma pessoa pode ter mais de um papel. Atenção: “Mídia” (o papel que cuida do site e quase tudo do painel) é
          diferente de “Líder · Midia” (líder só da equipe de voluntários da mídia). Quem coordena a mídia normalmente
          recebe os dois.
        </p>
        <p>Quem entra sem papel nenhum vê só uma tela de “aguardando acesso” até você dar um papel.</p>
      </HowItWorks>
    </div>
  );
}

const PROFILES = [
  {
    role: "Admin",
    text: "Tudo do painel. É o único que mexe em Equipe (convites e papéis).",
  },
  {
    role: "Mídia (cuida do site)",
    text: "Quase tudo do Admin: o site (conteúdo, imagens, aparência), aprovações, escala e voluntários de todos os ministérios e Auditoria. Só não mexe em Equipe.",
  },
  {
    role: "Só inscrições de um evento",
    text: "Pra quem organiza um evento sem ser líder (ex.: Família Run). Vê só as inscrições daquele evento. Dá-se no convite ou na tela de inscritos do evento.",
  },
  {
    role: "Líder (de um ministério)",
    text: "Tudo do ministério dele: voluntários (inclusive antecedentes), escala e inscrições. Cria eventos e avisos e envia para a Mídia aprovar. Não mexe na cara do site nem coloca imagens: manda pra Mídia.",
  },
];
