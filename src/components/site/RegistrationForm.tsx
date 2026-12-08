"use client";

import { onPhoneInput } from "@/lib/phone-mask";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CalendarPlus, CheckCircle2 } from "lucide-react";
import { cn } from "cn";
import { registerForEvent, type RegisterState } from "@/lib/actions/registrations";
import { RETENTION_DAYS } from "@/lib/registration-rules";
import { useFormSubmit } from "@/lib/use-form-submit";
import { FIRST_TIME_QUESTION } from "@/lib/site-config";
import { CustomQuestions } from "@/components/site/CustomQuestions";
import type { FormField } from "@/lib/event-form";
import { trackEvent } from "@/lib/analytics";

const inputClass = (error?: string) =>
  cn(
    "h-14 w-full rounded-2xl border-2 bg-card px-5 text-[17px] outline-none",
    error ? "border-danger" : "border-line focus:border-ink"
  );

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="text-sm font-bold text-danger">
      {message}
    </p>
  ) : null;
}

export function RegistrationForm({
  slug,
  askPartySize,
  askFirstTime,
  fields = [],
  maxPartySize,
  source,
  openedAt,
  calendarHref,
  whatsappHref,
}: {
  slug: string;
  askPartySize: boolean;
  askFirstTime: boolean;
  /** Perguntas extras do evento (formulário personalizado). */
  fields?: FormField[];
  maxPartySize: number;
  source: "site" | "qr";
  openedAt: number;
  calendarHref: string;
  whatsappHref: string | null;
}) {
  const [state, formAction, pending] = useActionState<RegisterState, FormData>(
    registerForEvent.bind(null, slug),
    undefined
  );
  const { formProps, fieldErrors } = useFormSubmit(state, formAction);
  const [partySize, setPartySize] = useState(1);
  const tracked = useRef(false);
  useEffect(() => {
    if (state?.ok && !state.already && !tracked.current) {
      tracked.current = true;
      trackEvent("registration_complete", { event_slug: slug });
    }
  }, [state, slug]);

  if (state?.ok) {
    return (
      <div role="status" className="flex flex-col gap-5 rounded-3xl border border-line bg-card p-7">
        <CheckCircle2 size={40} strokeWidth={2} className="text-success" aria-hidden="true" />
        <div className="flex flex-col gap-2">
          <p className="text-2xl font-black">
            {state.already ? "Você já está inscrito(a)!" : "Inscrição confirmada!"}
          </p>
          <p className="text-[17px] text-soft">
            {state.already
              ? "Esse WhatsApp já estava na lista deste evento. Te esperamos!"
              : `${state.firstName ? `${state.firstName}, t` : "T"}e esperamos lá!${
                  state.people && state.people > 1 ? ` Vocês ${state.people} já estão na lista.` : ""
                } Se precisar, a equipe fala com você pelo WhatsApp.`}
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <a
            href={calendarHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-accent px-6 text-[15px] font-extrabold text-on-accent"
          >
            <CalendarPlus size={18} strokeWidth={2} aria-hidden="true" />
            Adicionar à agenda
          </a>
          {whatsappHref ? (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center rounded-full border-2 border-ink px-6 text-[15px] font-extrabold"
            >
              Falar no WhatsApp
            </a>
          ) : null}
          <Link href="/agenda" className="inline-flex min-h-12 items-center justify-center px-2 link-more">
            Ver a agenda
          </Link>
        </div>
      </div>
    );
  }

  const err = fieldErrors;

  return (
    <form {...formProps} className="flex flex-col gap-6" noValidate>
      {state && !state.ok ? (
        <p role="alert" className="rounded-2xl bg-danger/10 px-5 py-4 text-[15px] font-bold text-danger">
          {state.error}
        </p>
      ) : null}

      <input type="hidden" name="source" value={source} />
      <input type="hidden" name="t" value={openedAt} />
      {/* Armadilha pra robô: pessoa não vê nem alcança pelo teclado. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Não preencha</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="name" className="text-[15px] font-extrabold">
          Seu nome
        </label>
        <input
          id="name"
          name="name"
          autoComplete="name"
          required
          maxLength={120}
          aria-invalid={!!err?.name}
          aria-describedby={err?.name ? "name-error" : undefined}
          className={inputClass(err?.name)}
        />
        <FieldError id="name-error" message={err?.name} />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="phone" className="text-[15px] font-extrabold">
          WhatsApp, com DDD
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          onInput={onPhoneInput}
          inputMode="tel"
          autoComplete="tel"
          placeholder="(27) 99999-0000"
          required
          aria-invalid={!!err?.phone}
          aria-describedby={err?.phone ? "phone-error" : undefined}
          className={inputClass(err?.phone)}
        />
        <FieldError id="phone-error" message={err?.phone} />
      </div>

      {askFirstTime ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-[15px] font-extrabold">{FIRST_TIME_QUESTION}</legend>
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: "sim", label: "Sim, é a primeira" },
              { value: "nao", label: "Não, já participei" },
            ].map((o) => (
              <label
                key={o.value}
                className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 border-line bg-card px-5 text-[17px] font-bold has-[:checked]:border-ink has-[:checked]:bg-sand"
              >
                <input
                  type="radio"
                  name="firstTime"
                  value={o.value}
                  className="size-5 accent-ink"
                />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <CustomQuestions fields={fields} errors={err} />

      {askPartySize ? (
        <div className="flex flex-col gap-2">
          <label htmlFor="partySize" className="text-[15px] font-extrabold">
            Quantas pessoas vêm, contando você?
          </label>
          <select
            id="partySize"
            name="partySize"
            value={partySize}
            onChange={(e) => setPartySize(Number(e.target.value) || 1)}
            aria-invalid={!!err?.partySize}
            className={inputClass(err?.partySize)}
          >
            {Array.from({ length: Math.max(maxPartySize, 1) }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n === 1 ? "Só eu" : `${n} pessoas`}
              </option>
            ))}
          </select>
          <FieldError id="partySize-error" message={err?.partySize} />
          {partySize > 1 ? (
            <div className="mt-3 flex flex-col gap-4">
              <p className="text-sm text-soft">
                Cada pessoa entra na lista com o próprio nome. Criança ou quem não tem celular: use o seu WhatsApp.
              </p>
              {Array.from({ length: partySize - 1 }, (_, i) => i + 2).map((n) => {
                const key = `companion${n}`;
                return (
                  <fieldset key={key} className="flex flex-col gap-4 rounded-2xl border-2 border-line bg-card p-5">
                    <legend className="px-1 text-[15px] font-extrabold">{n}ª pessoa</legend>
                    <div className="flex flex-col gap-2">
                      <label htmlFor={`${key}Name`} className="text-[15px] font-bold">
                        Nome
                      </label>
                      <input
                        id={`${key}Name`}
                        name={`${key}Name`}
                        autoComplete="off"
                        maxLength={120}
                        required
                        aria-invalid={!!err?.[`${key}Name`]}
                        aria-describedby={err?.[`${key}Name`] ? `${key}Name-error` : undefined}
                        className={inputClass(err?.[`${key}Name`])}
                      />
                      <FieldError id={`${key}Name-error`} message={err?.[`${key}Name`]} />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label htmlFor={`${key}Phone`} className="text-[15px] font-bold">
                        WhatsApp, com DDD
                      </label>
                      <input
                        id={`${key}Phone`}
                        name={`${key}Phone`}
                        type="tel"
                        onInput={onPhoneInput}
                        inputMode="tel"
                        autoComplete="off"
                        placeholder="(27) 99999-0000"
                        required
                        aria-invalid={!!err?.[`${key}Phone`]}
                        aria-describedby={err?.[`${key}Phone`] ? `${key}Phone-error` : undefined}
                        className={inputClass(err?.[`${key}Phone`])}
                      />
                      <FieldError id={`${key}Phone-error`} message={err?.[`${key}Phone`]} />
                    </div>
                    {askFirstTime ? (
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] font-bold">
                        <input type="checkbox" name={`${key}FirstTime`} value="sim" className="size-5 shrink-0 accent-ink" />
                        É a primeira vez dessa pessoa
                      </label>
                    ) : null}
                    <CustomQuestions fields={fields} person={n} errors={err} />
                  </fieldset>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <label className="flex cursor-pointer items-start gap-3 text-[15px]">
          <input
            type="checkbox"
            name="consent"
            required
            aria-invalid={!!err?.consent}
            className="mt-0.5 size-5 shrink-0 accent-ink"
          />
          <span>
            Autorizo a igreja a usar meu nome e WhatsApp{fields.some((f) => f.type !== "info") ? ", as respostas acima" : ""}
            {partySize > 1 ? " (e os dados de quem vem comigo)" : ""} só pra organizar este evento. Os dados são apagados {RETENTION_DAYS} dias depois dele.
          </span>
        </label>
        <FieldError id="consent-error" message={err?.consent} />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="min-h-14 rounded-full bg-ink px-8 text-[17px] font-extrabold text-paper disabled:opacity-50"
      >
        {pending ? "Enviando…" : "Confirmar inscrição"}
      </button>
    </form>
  );
}
