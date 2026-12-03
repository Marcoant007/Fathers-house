import type { Metadata } from "next";
import { getActor, isEditor } from "@/lib/auth-and-audit";
import { CalendarCheck, History, ShieldAlert, Users } from "lucide-react";
import { getAuditStats, getFilteredAuditLog } from "@/lib/queries/audit";
import { fromSaoPauloInput, toSaoPauloInput } from "@/lib/datetime";
import { getStaffMembers } from "@/lib/queries/staff";
import { Panel } from "@/components/admin/Panel";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatCard, StatStrip } from "@/components/admin/ui/StatCard";
import { HowItWorks } from "@/components/admin/ui/HowItWorks";
import { AuditTimeline } from "@/components/admin/AuditTimeline";
import type { AuditAction, AuditEntity } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Auditoria" };

const ENTITY_LABELS: Record<AuditEntity, string> = {
  EVENT: "Evento",
  ANNOUNCEMENT: "Aviso",
  ALBUM: "Álbum",
  PHOTO: "Foto",
  MINISTRY: "Ministério",
  SERVICE: "Culto",
  SITE_SETTINGS: "Aparência",
  STAFF_MEMBER: "Equipe",
  FAQ: "Tira-dúvidas",
  REGISTRATION: "Inscrição",
  LIVE_STREAM: "Live",
  GIVING_PROJECT: "Projeto",
  VOLUNTEER: "Voluntário",
  MINISTRY_FUNCTION: "Função",
  ROSTER_PERIOD: "Escala do mês",
};

const ACTION_LABELS: Record<AuditAction, string> = {
  CREATE: "Criou",
  UPDATE: "Atualizou",
  DELETE: "Removeu",
  PUBLISH: "Publicou",
  UNPUBLISH: "Despublicou",
  SUBMIT: "Enviou p/ aprovação",
  APPROVE: "Aprovou",
  REJECT: "Devolveu",
  UPLOAD: "Enviou foto",
  ROLE_GRANT: "Concedeu papel",
  ROLE_REVOKE: "Removeu papel",
  SETTINGS_CHANGE: "Alterou config.",
  EXPORT: "Exportou",
  VIEW_SENSITIVE: "Viu dado sensível",
};

const ENTITY_VALUES = Object.keys(ENTITY_LABELS) as AuditEntity[];
const ACTION_VALUES = Object.keys(ACTION_LABELS) as AuditAction[];

function isEntity(value: string): value is AuditEntity {
  return (ENTITY_VALUES as string[]).includes(value);
}

function isAction(value: string): value is AuditAction {
  return (ACTION_VALUES as string[]).includes(value);
}

function renderedAt() {
  return new Date();
}

export default async function AuditoriaPage({
  searchParams,
}: {
  searchParams: Promise<{ pessoa?: string; tipo?: string; acao?: string; de?: string; ate?: string }>;
}) {
  const actor = await getActor();
  if (!isEditor(actor)) {
    return <p className="text-soft">Só Admin e Mídia veem a auditoria.</p>;
  }

  const params = await searchParams;
  const filters = {
    actorId: params.pessoa || undefined,
    entityType: params.tipo && isEntity(params.tipo) ? params.tipo : undefined,
    action: params.acao && isAction(params.acao) ? params.acao : undefined,
    // Datas do filtro são dias de Brasília, não do servidor (que roda em UTC).
    from: params.de ? (fromSaoPauloInput(`${params.de}T00:00`) ?? undefined) : undefined,
    to: params.ate ? (fromSaoPauloInput(`${params.ate}T23:59`) ?? undefined) : undefined,
  };

  const hasFilters = Object.values(params).some(Boolean);
  const now = renderedAt();
  const todayYmd = toSaoPauloInput(now).slice(0, 10);
  const weekYmd = toSaoPauloInput(new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000)).slice(0, 10);
  const [entries, members, stats] = await Promise.all([
    getFilteredAuditLog(filters, 150),
    getStaffMembers(),
    getAuditStats(fromSaoPauloInput(`${todayYmd}T00:00`) ?? now, fromSaoPauloInput(`${weekYmd}T00:00`) ?? now),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Auditoria" subtitle="Tudo o que foi feito no painel, e por quem" />

      <StatStrip>
        <StatCard tone="green" icon={CalendarCheck} value={stats.today} label={stats.today === 1 ? "ação hoje" : "ações hoje"} href={`/backstage/auditoria?de=${todayYmd}`} />
        <StatCard tone="teal" icon={History} value={stats.week} label="nos últimos 7 dias" href={`/backstage/auditoria?de=${weekYmd}`} />
        <StatCard tone="blue" icon={Users} value={stats.actors} label={stats.actors === 1 ? "pessoa mexeu" : "pessoas mexeram"} hint="nos últimos 7 dias" />
        <StatCard
          tone={stats.sensitive ? "amber" : "neutral"}
          icon={ShieldAlert}
          value={stats.sensitive}
          label="dados sensíveis vistos"
          hint="antecedentes · 7 dias"
          href={`/backstage/auditoria?acao=VIEW_SENSITIVE&de=${weekYmd}`}
        />
      </StatStrip>

      <Panel>
        <form className="flex flex-wrap items-end gap-4" method="GET">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pessoa" className="text-sm font-extrabold">
              Pessoa
            </label>
            <select
              id="pessoa"
              name="pessoa"
              defaultValue={params.pessoa ?? ""}
              className="h-11 min-w-[160px] rounded-xl border-2 border-line bg-card px-3 text-sm outline-none focus:border-ink"
            >
              <option value="">Todas</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="tipo" className="text-sm font-extrabold">
              Tipo
            </label>
            <select
              id="tipo"
              name="tipo"
              defaultValue={params.tipo ?? ""}
              className="h-11 min-w-[140px] rounded-xl border-2 border-line bg-card px-3 text-sm outline-none focus:border-ink"
            >
              <option value="">Todos</option>
              {ENTITY_VALUES.map((value) => (
                <option key={value} value={value}>
                  {ENTITY_LABELS[value]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="acao" className="text-sm font-extrabold">
              Ação
            </label>
            <select
              id="acao"
              name="acao"
              defaultValue={params.acao ?? ""}
              className="h-11 min-w-[160px] rounded-xl border-2 border-line bg-card px-3 text-sm outline-none focus:border-ink"
            >
              <option value="">Todas</option>
              {ACTION_VALUES.map((value) => (
                <option key={value} value={value}>
                  {ACTION_LABELS[value]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="de" className="text-sm font-extrabold">
              De
            </label>
            <input
              id="de"
              name="de"
              type="date"
              defaultValue={params.de ?? ""}
              className="h-11 rounded-xl border-2 border-line bg-card px-3 text-sm outline-none focus:border-ink"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ate" className="text-sm font-extrabold">
              Até
            </label>
            <input
              id="ate"
              name="ate"
              type="date"
              defaultValue={params.ate ?? ""}
              className="h-11 rounded-xl border-2 border-line bg-card px-3 text-sm outline-none focus:border-ink"
            />
          </div>

          <button
            type="submit"
            className="h-11 rounded-full bg-ink px-6 text-sm font-extrabold text-paper"
          >
            Filtrar
          </button>
          {hasFilters ? (
            <a href="/backstage/auditoria" className="h-11 px-2 text-sm font-extrabold text-soft">
              Limpar
            </a>
          ) : null}
        </form>
      </Panel>

      <Panel>
        <AuditTimeline entries={entries} />
      </Panel>

      <HowItWorks>
        <p>
          Cada criação, edição, aprovação, exclusão e cada vez que alguém abre um dado sensível (antecedentes) fica
          registrado aqui com nome, papel e horário. O registro não pode ser apagado nem alterado, nem pelo Admin.
        </p>
        <p>Mostra as últimas 150 ações; use os filtros pra achar algo mais antigo.</p>
      </HowItWorks>
    </div>
  );
}
