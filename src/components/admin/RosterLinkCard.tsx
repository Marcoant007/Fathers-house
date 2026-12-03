"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronDown, Copy, ExternalLink, Link2, LoaderCircle, RefreshCw, Settings2 } from "lucide-react";
import { fieldInputClass } from "@/components/admin/FormField";
import { syncRosterSlots, updateRosterDeadline } from "@/lib/actions/roster-periods";
import { WhatsAppIcon, whatsappButtonClass } from "@/components/icons/WhatsAppIcon";

/** Link público do mês + mensagem pronta pros grupos + prazo (admin muda). */
export function RosterLinkCard({
  periodId,
  month,
  monthName,
  open,
  deadlineLabel,
  deadlineInput,
  canEdit,
  extra,
}: {
  periodId: string;
  month: string;
  monthName: string;
  open: boolean;
  /** "quinta-feira, 25/11" */
  deadlineLabel: string;
  /** "2026-11-25" */
  deadlineInput: string;
  canEdit: boolean;
  /** Mais ações dentro de "Ajustes do mês" (ex.: apagar o mês). */
  extra?: React.ReactNode;
}) {
  const router = useRouter();
  const [deadline, setDeadline] = useState(deadlineInput);
  const [pending, startTransition] = useTransition();
  const path = `/escala/${month}`;

  const url = () => `${window.location.origin}${path}`;
  const message = () =>
    `Escala de ${monthName}! 🙌\nMarque até ${deadlineLabel} em quais cultos e eventos você pode servir:\n${url()}\n\nQuem não responder pode ser escalado em qualquer data.`;

  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(done);
    } catch {
      toast.error("Não deu pra copiar. Selecione o link e copie na mão.");
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-tint-green text-tint-green-ink">
          <Link2 size={18} strokeWidth={2} aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="font-extrabold">Link do mês pros voluntários</p>
          <p className="truncate text-sm text-soft">{path}</p>
        </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => copy(message(), "Mensagem copiada! É só colar no grupo.")}
          className={whatsappButtonClass.replace("whitespace-nowrap", "whitespace-normal") + " py-2 text-left"}
        >
          <WhatsAppIcon /> Copiar mensagem pro WhatsApp
        </button>
        <button
          type="button"
          onClick={() => copy(url(), "Link copiado!")}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-line px-5 text-sm font-extrabold hover:border-ink"
        >
          <Copy size={16} strokeWidth={2} aria-hidden="true" /> Copiar só o link
        </button>
        <a
          href={path}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-line px-5 text-sm font-extrabold hover:border-ink"
        >
          <ExternalLink size={16} strokeWidth={2} aria-hidden="true" /> Ver como o voluntário vê
        </a>
      </div>
      </div>

      {canEdit ? (
        <details className="group border-t border-line pt-3">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-extrabold text-soft hover:text-ink [&::-webkit-details-marker]:hidden">
            <Settings2 size={16} strokeWidth={2} aria-hidden="true" /> Ajustes do mês (prazo {open ? `até ${deadlineLabel}` : "encerrado"})
            <ChevronDown size={16} strokeWidth={2} aria-hidden="true" className="transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-3 flex flex-col gap-4">
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const result = await updateRosterDeadline(periodId, deadline);
              if (result.error) {
                toast.error(result.error);
                return;
              }
              toast.success("Prazo atualizado.");
              startTransition(() => router.refresh());
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="roster-deadline" className="text-sm font-extrabold">
              Prazo pra responder
            </label>
            <input
              id="roster-deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className={fieldInputClass() + " w-48"}
            />
          </div>
          <button
            type="submit"
            disabled={pending || deadline === deadlineInput || !deadline}
            className="flex min-h-12 items-center gap-2 rounded-full bg-ink px-5 text-sm font-extrabold text-paper disabled:opacity-40"
          >
            {pending ? <LoaderCircle size={16} strokeWidth={2} aria-hidden="true" className="animate-spin" /> : null}
            Mudar prazo
          </button>
        </form>
        <SyncSlotsButton periodId={periodId} />
        {extra}
          </div>
        </details>
      ) : null}
    </div>
  );
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Traz pra lista do mês o que mudou em Cultos depois que o mês foi aberto. */
function SyncSlotsButton({ periodId }: { periodId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="min-w-60 flex-1 text-sm text-soft">
        Mudou algo em <b className="text-ink">Cultos</b> depois de abrir o mês? Atualize a lista (eventos da Agenda já entram sozinhos).
      </p>
      <button
        type="button"
        disabled={pending}
        aria-busy={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await syncRosterSlots(periodId);
            if (result.error) {
              toast.error(result.error);
              return;
            }
            const { added = 0, removed = 0, renamed = 0, keptWithMarks = 0 } = result;
            const changes = [
              added ? plural(added, "item novo", "itens novos") : null,
              removed ? plural(removed, "removido", "removidos") : null,
              renamed ? plural(renamed, "renomeado", "renomeados") : null,
            ].filter(Boolean);
            if (changes.length === 0) toast.success("Nada pra atualizar: a lista do mês já bate com Cultos e Agenda.");
            else toast.success(`Lista do mês atualizada: ${changes.join(", ")}.`);
            if (keptWithMarks > 0) {
              toast.warning(
                `${plural(keptWithMarks, "item saiu", "itens saíram")} de Cultos/Agenda mas ficou na lista, porque já tem gente que marcou.`
              );
            }
            startTransition(() => router.refresh());
          })
        }
        className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink px-5 text-sm font-extrabold disabled:opacity-60"
      >
        {pending ? (
          <LoaderCircle size={16} strokeWidth={2} aria-hidden="true" className="animate-spin" />
        ) : (
          <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
        )}
        Atualizar cultos e eventos do mês
      </button>
    </div>
  );
}
