"use client";

import { useActionState, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Palette, Plus, Search, ShieldCheck, Ticket, Users, X } from "lucide-react";
import type { Ministry, StaffRole } from "@/generated/prisma/client";
import {
  ChoiceCard,
  ChoiceDetails,
  ChoicePill,
  FooterNote,
  FormError,
  FormStep,
  SubmitButton,
  footerWithNoteClass,
} from "@/components/admin/ui/FormKit";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { grantRole, revokeRole, type StaffActionState } from "@/lib/actions/staff";
import { addEventManager, removeEventManager } from "@/lib/actions/event-managers";
import { useFormSubmit } from "@/lib/use-form-submit";

const ROLE_LABELS = { ADMIN: "Admin", MIDIA: "Mídia", LIDER: "Líder" } as const;

const GLOBAL_ROLES = [
  {
    value: "ADMIN",
    label: "Admin",
    icon: ShieldCheck,
    hint: "Tudo do painel. É o único que convida pessoas e muda papéis.",
  },
  {
    value: "MIDIA",
    label: "Mídia (cuida do site)",
    icon: Palette,
    hint: "Cuida do site (textos, fotos, aparência), aprova eventos e avisos e vê escala e voluntários de todos os ministérios.",
  },
] as const;

type Kind = "" | "ADMIN" | "MIDIA" | "LIDER" | "EVENTO";

function normalize(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** "ADMIN" | "MIDIA" | "LIDER:<id do ministério>" | "EVENTO:<id do evento>" → campos que a action espera. */
function parseChoice(choice: string) {
  if (choice.startsWith("LIDER:")) return { role: "LIDER", ministryId: choice.slice("LIDER:".length), eventId: "" };
  if (choice.startsWith("EVENTO:")) return { role: "EVENTO", ministryId: "", eventId: choice.slice("EVENTO:".length) };
  return { role: choice, ministryId: "", eventId: "" };
}


type StaffMemberRole = StaffRole & { ministry: Ministry | null };

export function StaffRolesDialog({
  staffMemberId,
  staffName,
  roles,
  ministries,
  events,
  managedEvents,
  trigger,
  triggerClassName,
}: {
  staffMemberId: string;
  staffName: string;
  roles: StaffMemberRole[];
  ministries: Ministry[];
  /** Eventos com inscrição pelo site que ainda não acabaram. */
  events: { id: string; title: string; when: string }[];
  /** Eventos cujas inscrições a pessoa já cuida. */
  managedEvents: { eventId: string; event: { title: string } }[];
  trigger: React.ReactNode;
  triggerClassName?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>("");
  const [pickedMinistry, setPickedMinistry] = useState("");
  const [pickedEvent, setPickedEvent] = useState("");
  const [ministrySearch, setMinistrySearch] = useState("");
  const choice =
    kind === "LIDER"
      ? pickedMinistry && `LIDER:${pickedMinistry}`
      : kind === "EVENTO"
        ? pickedEvent && `EVENTO:${pickedEvent}`
        : kind;
  const { role, ministryId, eventId } = parseChoice(choice);
  const held = new Set([
    ...roles.map((r) => (r.role === "LIDER" ? `LIDER:${r.ministryId}` : r.role)),
    ...managedEvents.map((m) => `EVENTO:${m.eventId}`),
  ]);
  // Admin e Mídia já veem todas as inscrições: não faz sentido dar "só um evento".
  const seesAllEvents = held.has("ADMIN") || held.has("MIDIA");
  const eventChoices = seesAllEvents ? [] : events.filter((e) => !held.has(`EVENTO:${e.id}`));
  const globalChoices = GLOBAL_ROLES.filter((g) => !held.has(g.value));
  const ministryChoices = ministries.filter((m) => !held.has(`LIDER:${m.id}`));
  const shownMinistries = ministrySearch.trim()
    ? ministryChoices.filter((m) => normalize(m.name).includes(normalize(ministrySearch)))
    : ministryChoices;

  function pick(next: Kind) {
    setKind(next);
    setPickedMinistry("");
    setPickedEvent("");
    setMinistrySearch("");
  }
  function reset() {
    pick("");
  }

  const summary =
    kind === "ADMIN" || kind === "MIDIA"
      ? GLOBAL_ROLES.find((g) => g.value === kind)!.label
      : kind === "LIDER" && pickedMinistry
        ? `Líder de ${ministries.find((m) => m.id === pickedMinistry)?.name ?? ""}`
        : kind === "EVENTO" && pickedEvent
          ? `Inscrições de ${events.find((e) => e.id === pickedEvent)?.title ?? ""}`
          : "";
  const missing =
    kind === ""
      ? "Escolha o novo papel no passo 2."
      : kind === "LIDER" && !pickedMinistry
        ? "Marque qual ministério."
        : kind === "EVENTO" && !pickedEvent
          ? "Marque qual evento."
          : null;

  const [pendingRevoke, startRevoke] = useTransition();
  // Concedeu: limpa a escolha e mostra o "salvo" direto no fim do envio (sem useEffect).
  const action = async (prev: StaffActionState, formData: FormData): Promise<StaffActionState> => {
    let result: StaffActionState;
    if (eventId) {
      const fd = new FormData();
      fd.set("staffMemberId", staffMemberId);
      const res = await addEventManager(eventId, undefined, fd);
      result = res?.error ? { error: res.error } : {};
    } else {
      result = await grantRole(staffMemberId, prev, formData);
    }
    if (result && !result.error) {
      reset();
      router.push(`${pathname}?saved=role`);
    }
    return result;
  };
  const [state, formAction, pending] = useActionState<StaffActionState, FormData>(action, undefined);
  const { formProps, fieldErrors } = useFormSubmit(state, formAction);
  const roleError = fieldErrors?.role ?? fieldErrors?.ministryId;

  function revoke(task: () => Promise<unknown>, success: string, failure: string) {
    startRevoke(async () => {
      try {
        await task();
        toast.success(success);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : failure);
      }
    });
  }

  const current = [
    ...roles.map((r) => ({
      key: r.id,
      label: r.role === "LIDER" ? `Líder de ${r.ministry?.name ?? "ministério"}` : r.role === "MIDIA" ? "Mídia (cuida do site)" : ROLE_LABELS[r.role],
      onRemove: () => revoke(() => revokeRole(r.id), "Papel removido", "Não deu pra remover o papel."),
    })),
    ...managedEvents.map((m) => ({
      key: `ev-${m.eventId}`,
      label: `Inscrições de ${m.event.title}`,
      onRemove: () =>
        revoke(
          () => removeEventManager(m.eventId, staffMemberId),
          "Acesso às inscrições removido",
          "Não deu pra tirar o acesso."
        ),
    })),
  ];
  const nothingLeft = globalChoices.length === 0 && ministryChoices.length === 0 && eventChoices.length === 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setTimeout(reset, 200);
      }}
    >
      <DialogTrigger className={triggerClassName}>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Papéis de {staffName}</DialogTitle>
          <DialogDescription className="text-[15px] text-soft">
            O papel decide o que a pessoa vê e pode mexer no painel.
          </DialogDescription>
        </DialogHeader>

        <form {...formProps} className="flex flex-col gap-8 pt-2">
          <FormError message={state?.error} />

          <FormStep n={1} title="O que a pessoa já faz">
            {current.length === 0 ? (
              <p className="rounded-xl bg-sand px-4 py-3 text-sm text-soft">
                Nenhum papel ainda: a pessoa entra no painel, mas não vê nada.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {current.map((item) => (
                  <li
                    key={item.key}
                    className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border-2 border-line bg-card py-2 pr-2 pl-4"
                  >
                    <span className="text-[15px] font-extrabold">{item.label}</span>
                    <button
                      type="button"
                      disabled={pendingRevoke}
                      onClick={item.onRemove}
                      className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-extrabold text-danger hover:bg-danger/10 disabled:opacity-50"
                    >
                      <X size={16} strokeWidth={2.5} aria-hidden="true" /> Tirar
                      <span className="sr-only"> o papel {item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </FormStep>

          <FormStep n={2} title="Dar um novo papel" hint="Um por vez. Pra dar outro, é só repetir.">
            {roleError ? <p className="text-sm font-bold text-danger">{roleError}</p> : null}
            {nothingLeft ? (
              <p className="rounded-xl bg-sand px-4 py-3 text-sm text-soft">A pessoa já tem todos os papéis possíveis.</p>
            ) : null}
            {globalChoices.map((g) => (
              <ChoiceCard
                key={g.value}
                type="radio"
                name="roleKind"
                icon={g.icon}
                title={g.label}
                hint={g.hint}
                checked={kind === g.value}
                onChange={() => pick(g.value)}
              />
            ))}
            {ministryChoices.length > 0 ? (
              <ChoiceCard
                type="radio"
                name="roleKind"
                icon={Users}
                title="Líder de ministério"
                hint="Tudo desse ministério: voluntários (inclusive antecedentes), escala e inscrições. Envia eventos e avisos para a Mídia aprovar."
                checked={kind === "LIDER"}
                onChange={() => pick("LIDER")}
              >
                {kind === "LIDER" ? (
                  <ChoiceDetails title="Qual ministério?">
                    {ministryChoices.length > 8 ? (
                      <label className="relative">
                        <span className="sr-only">Procurar ministério</span>
                        <Search
                          size={16}
                          strokeWidth={2}
                          aria-hidden="true"
                          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-soft"
                        />
                        <input
                          type="search"
                          value={ministrySearch}
                          onChange={(e) => setMinistrySearch(e.target.value)}
                          placeholder="Procurar ministério"
                          className="h-11 w-full rounded-xl border-2 border-line bg-card pr-4 pl-10 text-[15px] outline-none focus:border-ink"
                        />
                      </label>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      {ministryChoices.map((m) => (
                        <ChoicePill
                          key={m.id}
                          type="radio"
                          name="ministryPick"
                          checked={pickedMinistry === m.id}
                          onChange={() => setPickedMinistry(m.id)}
                          hidden={pickedMinistry !== m.id && !shownMinistries.includes(m)}
                        >
                          {m.name}
                        </ChoicePill>
                      ))}
                      {shownMinistries.length === 0 ? (
                        <p className="text-sm text-soft">Nenhum ministério com “{ministrySearch}”.</p>
                      ) : null}
                    </div>
                  </ChoiceDetails>
                ) : null}
              </ChoiceCard>
            ) : null}
            {eventChoices.length > 0 ? (
              <ChoiceCard
                type="radio"
                name="roleKind"
                icon={Ticket}
                title="Só as inscrições de um evento"
                hint="Pra quem organiza um evento mas não é líder (ex.: Família Run). Vê só as inscrições dele: lista, presença e planilha."
                checked={kind === "EVENTO"}
                onChange={() => pick("EVENTO")}
              >
                {kind === "EVENTO" ? (
                  <ChoiceDetails title="Qual evento?">
                    <div className="flex flex-col gap-2">
                      {eventChoices.map((e) => (
                        <ChoicePill
                          key={e.id}
                          type="radio"
                          name="eventPick"
                          checked={pickedEvent === e.id}
                          onChange={() => setPickedEvent(e.id)}
                          block
                        >
                          {e.title} <span className="font-normal opacity-80">· {e.when}</span>
                        </ChoicePill>
                      ))}
                    </div>
                  </ChoiceDetails>
                ) : null}
              </ChoiceCard>
            ) : null}
          </FormStep>

          <input type="hidden" name="role" value={role} />
          <input type="hidden" name="ministryId" value={ministryId} />

          <DialogFooter className={footerWithNoteClass}>
            <FooterNote missing={missing}>
              <span className="text-soft">Vai ganhar: </span>
              <b>{summary}</b>
            </FooterNote>
            <SubmitButton pending={pending} disabled={!!missing} icon={Plus}>
              Dar papel
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
