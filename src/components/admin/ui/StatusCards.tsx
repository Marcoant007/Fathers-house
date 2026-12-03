import { CheckCircle2, FilePen, Hourglass, Layers } from "lucide-react";
import type { ContentStatus } from "@/generated/prisma/client";
import { StatCard, StatStrip } from "@/components/admin/ui/StatCard";

type Item = { status: ContentStatus };

/** Quantos em cada situação (a lista inteira, antes do filtro). */
export function countStatuses(items: Item[]) {
  return {
    all: items.length,
    PUBLISHED: items.filter((i) => i.status === "PUBLISHED").length,
    PENDING: items.filter((i) => i.status === "PENDING").length,
    DRAFT: items.filter((i) => i.status === "DRAFT").length,
  };
}

/**
 * Cartões de situação de Eventos/Avisos: publicados, aguardando aprovação,
 * rascunhos e todos. Cada cartão filtra a lista (?status=).
 */
export function StatusCards({
  basePath,
  counts,
  current,
  publishedHint,
  pendingHint,
}: {
  basePath: string;
  counts: ReturnType<typeof countStatuses>;
  current: ContentStatus | undefined;
  publishedHint?: string;
  pendingHint?: string;
}) {
  const href = (s?: ContentStatus) => (s ? `${basePath}?status=${s}` : basePath);
  return (
    <StatStrip>
      <StatCard
        tone="green"
        icon={CheckCircle2}
        value={counts.PUBLISHED}
        label={counts.PUBLISHED === 1 ? "publicado" : "publicados"}
        hint={publishedHint}
        href={href("PUBLISHED")}
        selected={current === "PUBLISHED"}
      />
      <StatCard
        tone={counts.PENDING > 0 ? "amber" : "neutral"}
        icon={Hourglass}
        value={counts.PENDING}
        label="aguardando aprovação"
        hint={pendingHint ?? (counts.PENDING > 0 ? "a Mídia precisa olhar" : "nada esperando ✓")}
        href={href("PENDING")}
        selected={current === "PENDING"}
      />
      <StatCard
        tone="blue"
        icon={FilePen}
        value={counts.DRAFT}
        label={counts.DRAFT === 1 ? "rascunho" : "rascunhos"}
        hint={counts.DRAFT > 0 ? "ainda não aparecem no site" : undefined}
        href={href("DRAFT")}
        selected={current === "DRAFT"}
      />
      <StatCard
        tone="teal"
        icon={Layers}
        value={counts.all}
        label="no total"
        href={href()}
        selected={current === undefined}
      />
    </StatStrip>
  );
}
