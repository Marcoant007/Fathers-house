"use client";

import { useActionState, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Ministry } from "@/generated/prisma/client";
import { Palette, Search, Send, ShieldCheck, Ticket, Users } from "lucide-react";
import { fieldInputClass } from "@/components/admin/FormField";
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
import { inviteMember, type StaffActionState } from "@/lib/actions/staff";
import { useFormSubmit } from "@/lib/use-form-submit";

const ROLE_OPTIONS = [
  {
    value: "ADMIN",
    label: "Admin",
    short: "Admin",
    icon: ShieldCheck,
    hint: "Tudo do painel. É o único que convida pessoas e muda papéis.",
  },
  {
    value: "MIDIA",
    label: "Mídia (cuida do site)",
    short: "Mídia",
    icon: Palette,
    hint: "Cuida do site (textos, fotos, aparência), aprova eventos e avisos e vê escala e voluntários de todos os ministérios.",
  },
] as const;

export function InviteMemberDialog({
  ministries,
  events = [],
  trigger,
  triggerClassName,
}: {
  ministries: Ministry[];
  /** Eventos com inscrição pelo site (pra "só cuida das inscrições de um evento"). */
  events?: { id: string; title: string; when: string }[];
  trigger: React.ReactNode;
  triggerClassName?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [roles, setRoles] = useState<string[]>([]);
  const [leaderOf, setLeaderOf] = useState<string[]>([]);
  const [eventsOf, setEventsOf] = useState<string[]>([]);
  const [leaderOpen, setLeaderOpen] = useState(false);
  const [eventOpen, setEventOpen] = useState(false);
  const [ministrySearch, setMinistrySearch] = useState("");

  function reset() {
    setRoles([]);
    setLeaderOf([]);
    setEventsOf([]);
    setLeaderOpen(false);
    setEventOpen(false);
    setMinistrySearch("");
  }
  function close() {
    setOpen(false);
    // limpa depois da animação de fechar, pra não trocar o conteúdo à vista
    setTimeout(reset, 200);
  }
  // Fecha e mostra o "enviado" direto no fim do envio (sem useEffect).
  const action = async (prev: StaffActionState, formData: FormData) => {
    const result = await inviteMember(prev, formData);
    if (result && !result.error) {
      setOpen(false);
      reset();
      router.push(`${pathname}?saved=invite`);
    }
    return result;
  };
  const [state, formAction, pending] = useActionState<StaffActionState, FormData>(action, undefined);
  const { formProps, fieldErrors } = useFormSubmit(state, formAction);

  function toggle(list: string[], value: string) {
    return list.includes(value) ? list.filter((r) => r !== value) : [...list, value];
  }

  const ministryName = new Map(ministries.map((m) => [m.id, m.name]));
  const eventTitle = new Map(events.map((e) => [e.id, e.title]));
  const shownMinistries = ministrySearch.trim()
    ? ministries.filter((m) => normalize(m.name).includes(normalize(ministrySearch)))
    : ministries;
  // Resumo em português no rodapé: "Mídia · Líder de Kids e Louvor".
  const summary = [
    ...ROLE_OPTIONS.filter((o) => roles.includes(o.value)).map((o) => o.short),
    leaderOf.length > 0 ? `Líder de ${joinNames(leaderOf.map((id) => ministryName.get(id) ?? ""))}` : null,
    eventsOf.length > 0 ? `Inscrições de ${joinNames(eventsOf.map((id) => eventTitle.get(id) ?? ""))}` : null,
  ].filter(Boolean);
  const missing =
    leaderOpen && leaderOf.length === 0
      ? "Marque qual ministério a pessoa lidera."
      : eventOpen && eventsOf.length === 0
        ? "Marque qual evento a pessoa vai cuidar."
        : summary.length === 0
          ? "Escolha o que a pessoa vai fazer (passo 2)."
          : null;

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <DialogTrigger className={triggerClassName}>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Convidar para a equipe</DialogTitle>
          <DialogDescription className="text-[15px] text-soft">
            A pessoa recebe um e-mail com o link pra criar a senha e entrar no painel.
          </DialogDescription>
        </DialogHeader>
        <form {...formProps} className="flex flex-col gap-8 pt-2">
          <FormError message={state?.error} />

          <FormStep n={1} title="Qual o e-mail da pessoa?">
            <label htmlFor="email" className="sr-only">
              E-mail
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="off"
              placeholder="pessoa@exemplo.com"
              className={fieldInputClass(!!fieldErrors?.email)}
              required
            />
            {fieldErrors?.email ? <p className="text-sm font-bold text-danger">{fieldErrors.email}</p> : null}
          </FormStep>

          <FormStep n={2} title="O que ela vai fazer no painel?" hint="Pode marcar mais de uma opção.">
            {fieldErrors?.roles ? <p className="text-sm font-bold text-danger">{fieldErrors.roles}</p> : null}

            {ROLE_OPTIONS.map((option) => (
              <ChoiceCard
                key={option.value}
                icon={option.icon}
                title={option.label}
                hint={option.hint}
                checked={roles.includes(option.value)}
                onChange={() => setRoles((prev) => toggle(prev, option.value))}
                name="roles"
                value={option.value}
              />
            ))}

            <ChoiceCard
              icon={Users}
              title="Líder de ministério"
              hint="Cuida de tudo do ministério dele: voluntários, escala e inscrições. Envia eventos e avisos para a Mídia aprovar."
              checked={leaderOpen}
              onChange={() => {
                setLeaderOpen((v) => !v);
                setLeaderOf([]);
                setMinistrySearch("");
              }}
            >
              {leaderOpen ? (
                <ChoiceDetails
                  title={
                    <>
                      Qual ministério?{" "}
                      {leaderOf.length > 0 ? (
                        <span className="font-bold text-soft">
                          ({leaderOf.length} {leaderOf.length === 1 ? "marcado" : "marcados"})
                        </span>
                      ) : null}
                    </>
                  }
                >
                  {ministries.length > 8 ? (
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
                    {ministries.map((ministry) => {
                      const checked = leaderOf.includes(ministry.id);
                      const hidden = !checked && !shownMinistries.includes(ministry);
                      return (
                        <ChoicePill
                          key={ministry.id}
                          name="leaderOf"
                          value={ministry.id}
                          checked={checked}
                          hidden={hidden}
                          onChange={() => setLeaderOf((prev) => toggle(prev, ministry.id))}
                        >
                          {ministry.name}
                        </ChoicePill>
                      );
                    })}
                    {shownMinistries.length === 0 ? (
                      <p className="text-sm text-soft">Nenhum ministério com “{ministrySearch}”.</p>
                    ) : null}
                  </div>
                </ChoiceDetails>
              ) : null}
            </ChoiceCard>

            {events.length > 0 ? (
              <ChoiceCard
                icon={Ticket}
                title="Só as inscrições de um evento"
                hint="Pra quem organiza um evento mas não é líder (ex.: Família Run). Vê só as inscrições dele, nada mais."
                checked={eventOpen}
                onChange={() => {
                  setEventOpen((v) => !v);
                  setEventsOf([]);
                }}
              >
                {eventOpen ? (
                  <ChoiceDetails title="Qual evento?">
                    <div className="flex flex-col gap-2">
                      {events.map((event) => (
                        <ChoicePill
                          key={event.id}
                          name="eventsOf"
                          value={event.id}
                          checked={eventsOf.includes(event.id)}
                          onChange={() => setEventsOf((prev) => toggle(prev, event.id))}
                          block
                        >
                          {event.title} <span className="font-normal opacity-80">· {event.when}</span>
                        </ChoicePill>
                      ))}
                    </div>
                  </ChoiceDetails>
                ) : null}
              </ChoiceCard>
            ) : null}
          </FormStep>

          <DialogFooter className={footerWithNoteClass}>
            <FooterNote missing={missing}>
              <span className="text-soft">Vai entrar como: </span>
              <b>{summary.join(" · ")}</b>
            </FooterNote>
            <SubmitButton pending={pending} disabled={!!missing} icon={Send} pendingLabel="Enviando…">
              Enviar convite
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function normalize(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function joinNames(names: string[]) {
  return names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
}
