"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "cn";
import { deleteRegistration, setRegistrationCancelled, setRegistrationCheckIn } from "@/lib/actions/registrations";
import { DeleteButton } from "@/components/admin/DeleteButton";

/**
 * Presença (check-in na porta) e cancelar/reativar, numa linha da lista de
 * inscritos. Cancelada ganha também "Excluir" (de vez, com confirmação).
 */
export function RegistrationRowActions({
  id,
  name,
  present,
  cancelled,
  listHref,
  groupNames = [],
  deleteBlockedBy = [],
}: {
  id: string;
  name: string;
  present: boolean;
  cancelled: boolean;
  listHref: string;
  /** Quem veio com esta pessoa (sai junto ao excluir). */
  groupNames?: string[];
  /** Quem veio junto e ainda está confirmado: impede excluir. */
  deleteBlockedBy?: string[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run(task: () => Promise<void>, fail: string) {
    startTransition(async () => {
      try {
        await task();
        router.refresh();
      } catch {
        toast.error(fail);
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {!cancelled ? (
        <button
          type="button"
          disabled={pending}
          aria-pressed={present}
          onClick={() => run(() => setRegistrationCheckIn(id, !present), "Não deu pra marcar a presença.")}
          className={cn(
            "min-h-11 rounded-full border-2 px-4 text-sm font-extrabold disabled:opacity-50",
            present ? "border-success bg-success text-paper" : "border-ink"
          )}
        >
          {present ? "✓ Presente" : "Marcar presença"}
        </button>
      ) : null}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          run(() => setRegistrationCancelled(id, !cancelled), "Não deu pra atualizar a inscrição.")
        }
        className={cn(
          "min-h-11 rounded-full px-3 text-sm font-extrabold disabled:opacity-50",
          cancelled ? "text-ink underline" : "text-danger"
        )}
      >
        {cancelled ? "Reativar" : "Cancelar"}
      </button>
      {cancelled && deleteBlockedBy.length === 0 ? (
        <DeleteButton
          itemId={id}
          itemTitle={name}
          itemLabel="inscrição"
          listHref={listHref}
          deleteAction={deleteRegistration}
          variant="compact"
          description={`Apaga a inscrição de ${name} pra sempre: some da lista e da planilha. Não dá pra desfazer.${
            groupNames.length > 0
              ? ` Também apaga ${groupNames.join(", ")}, que ${groupNames.length === 1 ? "veio" : "vieram"} junto.`
              : ""
          }`}
        />
      ) : null}
      {cancelled && deleteBlockedBy.length > 0 ? (
        <span className="max-w-56 text-xs text-soft">
          Pra excluir, cancele antes {deleteBlockedBy.join(", ")} (veio junto).
        </span>
      ) : null}
    </div>
  );
}
