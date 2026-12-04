"use client";

import { useActionState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { UserPlus, X } from "lucide-react";
import { addEventManager, removeEventManager, type EventManagerState } from "@/lib/actions/event-managers";
import { Panel } from "@/components/admin/Panel";

type Person = { id: string; name: string };

/**
 * "Quem cuida das inscrições" deste evento: pessoas da Equipe que veem só as
 * inscrições dele (ex.: organização do Família Run), sem papel de ministério.
 */
export function EventManagersPanel({
  eventId,
  managers,
  candidates,
}: {
  eventId: string;
  managers: Person[];
  candidates: Person[];
}) {
  const router = useRouter();
  const [state, formAction, adding] = useActionState<EventManagerState, FormData>(
    addEventManager.bind(null, eventId),
    undefined
  );
  const [removing, startRemove] = useTransition();

  function remove(person: Person) {
    startRemove(async () => {
      try {
        await removeEventManager(eventId, person.id);
        toast.success(`${person.name} não cuida mais das inscrições deste evento.`);
        router.refresh();
      } catch {
        toast.error("Não deu pra tirar o acesso agora.");
      }
    });
  }

  return (
    <Panel className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-extrabold">Quem cuida das inscrições</h2>
        <p className="text-sm text-soft">
          Pra quem organiza o evento mas não é líder de ministério: vê e cuida só das inscrições deste evento.
        </p>
      </div>

      {managers.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {managers.map((person) => (
            <li
              key={person.id}
              className="flex min-h-11 items-center gap-2 rounded-full bg-tint-teal py-1 pr-1 pl-4 text-sm font-extrabold text-tint-teal-ink"
            >
              {person.name}
              <button
                type="button"
                disabled={removing}
                onClick={() => remove(person)}
                className="inline-flex min-h-9 items-center gap-1 rounded-full bg-card px-3 text-xs font-extrabold text-danger hover:bg-danger/10 disabled:opacity-50"
              >
                <X size={14} strokeWidth={2.5} aria-hidden="true" /> Tirar acesso
                <span className="sr-only"> de {person.name}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[15px] text-soft">Ninguém além da Mídia e do líder do ministério, por enquanto.</p>
      )}

      {candidates.length > 0 ? (
        <form action={formAction} className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-60 flex-1 flex-col gap-1.5 sm:flex-none">
            <label htmlFor="staffMemberId" className="text-sm font-extrabold">
              Dar acesso a
            </label>
            <select
              id="staffMemberId"
              name="staffMemberId"
              defaultValue=""
              required
              className="h-11 rounded-xl border-2 border-line bg-card px-3 text-[15px] outline-none focus:border-ink"
            >
              <option value="" disabled>
                Escolha uma pessoa da Equipe
              </option>
              {candidates.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={adding}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-extrabold text-paper disabled:opacity-50"
          >
            <UserPlus size={16} strokeWidth={2} aria-hidden="true" />
            {adding ? "Dando acesso…" : "Dar acesso"}
          </button>
          {state?.error ? (
            <p role="alert" className="basis-full text-sm font-bold text-danger">
              {state.error}
            </p>
          ) : null}
        </form>
      ) : (
        <p className="rounded-xl bg-tint-amber px-4 py-3 text-sm font-bold text-tint-amber-ink">
          Todo mundo que já está na Equipe vê estas inscrições. Pra chamar alguém de fora (ex.: quem organiza o
          evento), o Admin convida em <strong>Equipe → Convidar</strong> e marca este evento em “Só cuida das
          inscrições de um evento”.
        </p>
      )}
      {candidates.length > 0 ? (
        <p className="text-sm text-soft">
          A pessoa precisa estar na Equipe. Alguém novo? O Admin convida em Equipe → Convidar, escolhendo este evento.
        </p>
      ) : null}
    </Panel>
  );
}
