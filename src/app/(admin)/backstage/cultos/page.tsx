import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarDays, Church, Clock, Pencil, Plus } from "lucide-react";
import { isEditor, getActor } from "@/lib/auth-and-audit";
import { getServices } from "@/lib/queries/services";
import { deleteService } from "@/lib/actions/services";
import { Panel } from "@/components/admin/Panel";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatCard, StatStrip } from "@/components/admin/ui/StatCard";
import { HowItWorks } from "@/components/admin/ui/HowItWorks";
import { ServiceDialog } from "@/components/admin/ServiceDialog";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { SaveSuccessDialog } from "@/components/admin/SaveSuccessDialog";
import { WEEKDAY_FULL, formatServiceTime } from "@/lib/format";
import { serviceSlots } from "@/lib/live-rules";
import { fromSaoPauloInput } from "@/lib/datetime";

export const metadata: Metadata = { title: "Cultos" };

function renderedAt() {
  return new Date();
}

export default async function CultosPage() {
  const actor = await getActor();
  if (!isEditor(actor)) {
    return <p className="text-soft">Só mídia/admin gerenciam cultos.</p>;
  }

  const services = await getServices();
  const days = new Set(services.map((s) => s.weekday)).size;
  const now = renderedAt();
  const nextSlot = serviceSlots(services, now, { daysBack: 0, daysAhead: 7, max: 30 }).find(
    (slot) => (fromSaoPauloInput(slot.startsAtInput)?.getTime() ?? 0) > now.getTime()
  );
  // label = "Dom 07/12 · 19h · Culto da Família"
  const [dayPart, timePart] = nextSlot ? nextSlot.label.split(" · ") : [];
  const next = nextSlot
    ? { short: `${dayPart.split(" ")[0]} ${timePart}`, hint: `${nextSlot.title} · ${dayPart.split(" ")[1]}` }
    : null;

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <SaveSuccessDialog messages={{ create: "Culto criado!", update: "Culto atualizado!" }} />
      </Suspense>

      <PageHeader title="Cultos" subtitle="Os cultos de toda semana">
        <ServiceDialog
          trigger={
            <span className="flex items-center gap-2">
              <Plus size={18} strokeWidth={2} aria-hidden="true" /> Novo culto
            </span>
          }
          triggerClassName="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-[15px] font-extrabold text-paper"
        />
      </PageHeader>

      <StatStrip cols={3}>
        <StatCard tone="green" icon={Church} value={services.length} label={services.length === 1 ? "culto por semana" : "cultos por semana"} />
        <StatCard tone="teal" icon={CalendarDays} value={days} label={days === 1 ? "dia da semana" : "dias da semana"} />
        <StatCard
          tone="blue"
          icon={Clock}
          value={next ? next.short : "—"}
          label="próximo culto"
          hint={next ? next.hint : "cadastre o primeiro culto"}
        />
      </StatStrip>

      <Panel className="overflow-x-auto p-0">
        {services.length === 0 ? (
          <p className="p-8 text-soft">Nenhum culto cadastrado ainda.</p>
        ) : (
          <table className="w-full text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-xs font-extrabold text-soft uppercase">
                <th className="px-6 py-4">Nome</th>
                <th className="px-6 py-4">Dia</th>
                <th className="px-6 py-4">Horário</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {services.map((service) => (
                <tr key={service.id} className="border-b border-line last:border-0">
                  <td className="px-6 py-4 font-bold">{service.name}</td>
                  <td className="px-6 py-4 text-soft">{WEEKDAY_FULL[service.weekday]}</td>
                  <td className="px-6 py-4 text-soft">{formatServiceTime(service.startsAt)}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <ServiceDialog
                        service={service}
                        trigger={
                          <span className="flex items-center gap-2">
                            <Pencil size={16} strokeWidth={2} aria-hidden="true" />
                            Editar
                            <span className="sr-only"> {service.name}</span>
                          </span>
                        }
                        triggerClassName="flex min-h-11 items-center rounded-full border-2 border-ink px-4 text-sm font-extrabold whitespace-nowrap"
                      />
                      <DeleteButton
                        itemId={service.id}
                        itemTitle={service.name}
                        itemLabel="culto"
                        listHref="/backstage/cultos"
                        deleteAction={deleteService}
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
          Os cultos daqui aparecem na <b>Agenda</b> do site (em “Toda semana”), na página inicial e no tira-dúvidas. Eles
          também são os dias da <b>escala</b> dos voluntários e as opções de data ao cadastrar uma <b>Live</b>.
        </p>
        <p>Mudou o horário? Edite aqui e tudo isso se atualiza junto.</p>
      </HowItWorks>
    </div>
  );
}
