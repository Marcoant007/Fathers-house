"use client";

import Image from "next/image";
import { cn } from "cn";
import { answerInputName, fieldsFor, hasOptions, type FormField } from "@/lib/event-form";

const inputClass = (error?: string) =>
  cn(
    "h-14 w-full rounded-2xl border-2 bg-card px-5 text-[17px] outline-none",
    error ? "border-danger" : "border-line focus:border-ink"
  );

const choiceCard =
  "flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 border-line bg-card px-5 text-[17px] font-bold has-[:checked]:border-ink has-[:checked]:bg-sand";

function QuestionImage({ src }: { src: string }) {
  // Proporção da própria foto (sem faixa branca); muito alta, limita a altura.
  return (
    <Image
      src={src}
      alt=""
      width={1200}
      height={900}
      sizes="(min-width: 640px) 560px, 100vw"
      quality={90}
      className="h-auto max-h-[70vh] w-full rounded-2xl border border-line bg-card object-contain"
    />
  );
}

/**
 * Perguntas extras do evento no formulário público. `person` 1 = quem inscreve
 * (todas as perguntas); 2, 3… = acompanhantes (só as marcadas "pra cada pessoa").
 */
export function CustomQuestions({
  fields,
  person = 1,
  errors,
}: {
  fields: FormField[];
  person?: number;
  errors?: Record<string, string>;
}) {
  const list = fieldsFor(fields, person);
  if (list.length === 0) return null;
  const main = person === 1;

  return (
    <>
      {list.map((field) => {
        const name = answerInputName(field.id, person);
        const error = errors?.[name];
        const errorId = `${name}-error`;
        const describedBy = [field.help ? `${name}-help` : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
        const title = (
          <>
            {field.label}
            {!field.required && field.type !== "info" ? <span className="font-normal text-soft"> (opcional)</span> : null}
          </>
        );
        const help = field.help ? (
          <p id={`${name}-help`} className="text-sm whitespace-pre-line text-soft">
            {field.help}
          </p>
        ) : null;
        const image = field.image && main ? <QuestionImage src={field.image} /> : null;
        const errorText = error ? (
          <p id={errorId} className="text-sm font-bold text-danger">
            {error}
          </p>
        ) : null;

        if (field.type === "info") {
          if (!main) return null;
          return (
            <div key={field.id} className="flex flex-col gap-3 rounded-2xl bg-site-soft p-5">
              {field.label ? <p className="text-lg font-extrabold">{field.label}</p> : null}
              {field.help ? <p className="text-[15px] leading-[1.6] whitespace-pre-line">{field.help}</p> : null}
              {field.image ? <QuestionImage src={field.image} /> : null}
            </div>
          );
        }

        if (hasOptions(field.type) && field.type !== "dropdown") {
          const multiple = field.type === "multiple";
          const withImages = field.options.some((o) => o.image);
          // Opções curtas (P, M, G…) lado a lado, pra lista não ficar enorme no celular.
          const compact = !withImages && field.options.length > 3 && field.options.every((o) => o.label.length <= 12);
          return (
            <fieldset key={field.id} className="flex flex-col gap-2" aria-describedby={describedBy}>
              <legend className="mb-2 text-[15px] font-extrabold">{title}</legend>
              {help}
              {image}
              {multiple ? <p className="text-sm text-soft">Pode marcar mais de uma.</p> : null}
              <div
                className={cn("grid gap-3", withImages ? "grid-cols-2" : compact ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-1")}
              >
                {field.options.map((o) =>
                  withImages ? (
                    <label
                      key={o.id}
                      className="flex cursor-pointer flex-col overflow-hidden rounded-2xl border-2 border-line bg-card has-[:checked]:border-ink has-[:checked]:bg-sand"
                    >
                      <span className="relative block aspect-square w-full bg-card">
                        {o.image ? (
                          <Image src={o.image} alt="" fill sizes="(min-width: 640px) 280px, 50vw" quality={85} className="object-contain" />
                        ) : null}
                      </span>
                      <span className="flex min-h-12 items-center gap-2.5 px-3 py-2 text-[15px] font-bold">
                        <input
                          type={multiple ? "checkbox" : "radio"}
                          name={name}
                          value={o.id}
                          className="size-5 shrink-0 accent-ink"
                        />
                        {o.label}
                      </span>
                    </label>
                  ) : (
                    <label key={o.id} className={choiceCard}>
                      <input
                        type={multiple ? "checkbox" : "radio"}
                        name={name}
                        value={o.id}
                        className="size-5 shrink-0 accent-ink"
                      />
                      {o.label}
                    </label>
                  )
                )}
              </div>
              {errorText}
            </fieldset>
          );
        }

        if (field.type === "yes_no") {
          return (
            <fieldset key={field.id} className="flex flex-col gap-2" aria-describedby={describedBy}>
              <legend className="mb-2 text-[15px] font-extrabold">{title}</legend>
              {help}
              {image}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: "sim", label: "Sim" },
                  { value: "nao", label: "Não" },
                ].map((o) => (
                  <label key={o.value} className={choiceCard}>
                    <input type="radio" name={name} value={o.value} className="size-5 accent-ink" />
                    {o.label}
                  </label>
                ))}
              </div>
              {errorText}
            </fieldset>
          );
        }

        const common = {
          id: name,
          name,
          "aria-invalid": !!error,
          "aria-describedby": describedBy,
        };
        let control: React.ReactNode;
        switch (field.type) {
          case "long_text":
            control = (
              <textarea {...common} rows={4} maxLength={2000} className={inputClass(error) + " h-auto py-4"} />
            );
            break;
          case "dropdown":
            control = (
              <select {...common} defaultValue="" className={inputClass(error)}>
                <option value="">Escolha</option>
                {field.options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            );
            break;
          case "number":
            control = <input {...common} type="text" inputMode="decimal" maxLength={15} className={inputClass(error)} />;
            break;
          case "date":
            control = <input {...common} type="date" className={inputClass(error)} />;
            break;
          default:
            control = <input {...common} maxLength={200} autoComplete="off" className={inputClass(error)} />;
        }
        return (
          <div key={field.id} className="flex flex-col gap-2">
            <label htmlFor={name} className={cn("text-[15px]", main ? "font-extrabold" : "font-bold")}>
              {title}
            </label>
            {help}
            {image}
            {control}
            {errorText}
          </div>
        );
      })}
    </>
  );
}
