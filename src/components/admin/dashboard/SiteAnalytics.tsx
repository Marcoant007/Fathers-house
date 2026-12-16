import { ChartNoAxesCombined } from "lucide-react";
import { Panel } from "@/components/admin/Panel";
import type { Actor } from "@/lib/auth-and-audit";
import { getSiteAnalytics, type AnalyticsDays } from "@/lib/queries/site-analytics";
import { AudienceDashboard } from "./AudienceDashboard";

type Props = { actor: Actor; days: AnalyticsDays; includeToday: boolean };

export async function SiteAnalytics({ actor, days, includeToday }: Props) {
  const result = await getSiteAnalytics(actor, days, includeToday);
  if (!result) return null;
  if (result.status === "ready") {
    return <AudienceDashboard data={result.data} days={days} includeToday={includeToday} />;
  }

  const messages = {
    missing: "Falta configurar o acesso de leitura do Google Analytics no servidor.",
    invalid: "Confira o ID numérico da propriedade e o arquivo JSON da conta de serviço.",
    unavailable: "Não foi possível consultar o Google Analytics. Tente novamente em alguns minutos. Se continuar, confira o acesso de leitura.",
  };
  return (
    <Panel className="flex items-center gap-4">
      <ChartNoAxesCombined className="size-11 shrink-0 rounded-2xl bg-ink p-2.5 text-accent" aria-hidden="true" />
      <div>
        <h2 className="text-lg font-extrabold">Audiência do site</h2>
        <p className="text-sm text-soft" role="status">{messages[result.status]}</p>
      </div>
    </Panel>
  );
}
