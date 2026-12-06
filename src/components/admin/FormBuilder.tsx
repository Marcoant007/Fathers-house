"use client";

import { useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronDownSquare,
  CircleDot,
  Copy,
  Hash,
  ImageIcon,
  Lock,
  Pencil,
  Plus,
  Shirt,
  Text,
  ThumbsUp,
  Trash2,
  Type,
  Users,
  Utensils,
  Vote,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import { ImageDrop } from "@/components/admin/ImageDrop";
import {
  FIELD_TEMPLATES,
  FIELD_TYPE_INFO,
  MAX_FIELDS,
  MAX_OPTIONS,
  hasOptions,
  newFieldId,
  type FieldType,
  type FormField,
} from "@/lib/event-form";
import { FIRST_TIME_QUESTION } from "@/lib/site-config";

// ---------------------------------------------------------------------
// Tipos de pergunta, agrupados do jeito que a pessoa pensa
// ---------------------------------------------------------------------

type Tone = "teal" | "blue" | "amber";

const TONE_CHIP: Record<Tone, string> = {
  teal: "bg-tint-teal text-tint-teal-ink",
  blue: "bg-tint-blue text-tint-blue-ink",
  amber: "bg-tint-amber text-tint-amber-ink",
};

const GROUPS: { title: string; hint: string; tone: Tone; types: FieldType[] }[] = [
  { title: "A pessoa escolhe", hint: "Você dá as opções", tone: "teal", types: ["single", "multiple", "dropdown", "yes_no"] },
  { title: "A pessoa escreve", hint: "Ela digita a resposta", tone: "blue", types: ["short_text", "long_text", "number", "date"] },
  { title: "Só mostrar", hint: "Sem resposta", tone: "amber", types: ["info"] },
];

const toneOf = (type: FieldType): Tone => GROUPS.find((g) => g.types.includes(type))!.tone;

const TYPE_ICONS: Record<FieldType, LucideIcon> = {
  short_text: Type,
  long_text: AlignLeft,
  single: CircleDot,
  multiple: CheckSquare,
  dropdown: ChevronDownSquare,
  number: Hash,
  date: CalendarDays,
  yes_no: ThumbsUp,
  info: Text,
};

const TEMPLATE_INFO: Record<string, { icon: LucideIcon; desc: string }> = {
  camisa: { icon: Shirt, desc: "PP até XG · cada pessoa escolhe" },
  alimentacao: { icon: Utensils, desc: "Texto curto · opcional" },
  idade: { icon: Hash, desc: "Número · cada pessoa responde" },
  enquete: { icon: Vote, desc: "Uma opção · só quem inscreve" },
};

/** Desenhinho de como a pergunta aparece (didático: a pessoa reconhece pelo formato). */
function TypeMock({ type }: { type: FieldType }) {
  const bar = (w: string) => <span className={cn("block h-1.5 rounded-full bg-current opacity-30", w)} />;
  const row = (mark: ReactNode, w: string) => (
    <span className="flex items-center gap-1.5">
      {mark}
      {bar(w)}
    </span>
  );
  const circle = (on = false) => (
    <span className={cn("size-2.5 shrink-0 rounded-full border-[1.5px] border-current", on && "bg-current")} />
  );
  const square = (on = false) => (
    <span className={cn("size-2.5 shrink-0 rounded-[2px] border-[1.5px] border-current", on && "bg-current")} />
  );
  let body: ReactNode;
  switch (type) {
    case "single":
      body = (
        <>
          {row(circle(true), "w-9")}
          {row(circle(), "w-7")}
        </>
      );
      break;
    case "multiple":
      body = (
        <>
          {row(square(true), "w-9")}
          {row(square(true), "w-7")}
        </>
      );
      break;
    case "dropdown":
      body = (
        <span className="flex h-5 items-center justify-between rounded-[5px] border-[1.5px] border-current px-1.5">
          {bar("w-7")}
          <ChevronDown size={10} strokeWidth={3} />
        </span>
      );
      break;
    case "yes_no":
      body = (
        <span className="flex gap-1 text-[9px] font-black">
          <span className="rounded-full border-[1.5px] border-current px-1">Sim</span>
          <span className="rounded-full border-[1.5px] border-current px-1">Não</span>
        </span>
      );
      break;
    case "short_text":
      body = <span className="block h-4 border-b-2 border-current opacity-60" />;
      break;
    case "long_text":
      body = (
        <>
          {bar("w-12")}
          {bar("w-12")}
          {bar("w-8")}
        </>
      );
      break;
    case "number":
      body = <span className="text-[13px] font-black tracking-wider">123</span>;
      break;
    case "date":
      body = <span className="text-[10px] font-black">dd/mm/aa</span>;
      break;
    case "info":
      body = (
        <span className="flex items-center gap-1.5">
          <ImageIcon size={14} strokeWidth={2.5} />
          {bar("w-6")}
        </span>
      );
      break;
  }
  return (
    <span
      aria-hidden="true"
      className={cn("flex h-12 w-20 shrink-0 flex-col justify-center gap-1.5 rounded-xl px-2.5", TONE_CHIP[toneOf(type)])}
    >
      {body}
    </span>
  );
}

// ---------------------------------------------------------------------
// Peças pequenas
// ---------------------------------------------------------------------

const inputClass =
  "w-full rounded-xl border-2 border-line bg-card px-4 text-[15px] outline-none placeholder:text-soft/70 focus:border-ink";

const ghostButton =
  "inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-extrabold text-soft hover:bg-sand hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent";

/** Chave liga/desliga (é um checkbox de verdade: teclado e leitor de tela funcionam). */
function Toggle({
  checked,
  defaultChecked,
  onChange,
  name,
  label,
  hint,
}: {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  name?: string;
  label: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
      <input
        type="checkbox"
        name={name}
        checked={checked}
        defaultChecked={defaultChecked}
        onChange={onChange ? (e) => onChange(e.target.checked) : undefined}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="relative mt-0.5 h-6 w-10 shrink-0 rounded-full bg-sand-2 transition-colors peer-checked:bg-tint-teal-ink peer-focus-visible:ring-2 peer-focus-visible:ring-ink peer-focus-visible:ring-offset-2 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-card after:shadow after:transition-transform peer-checked:after:translate-x-4"
      />
      <span className="flex flex-col text-[15px] leading-snug">
        <span className="font-bold">{label}</span>
        {hint ? <span className="text-sm text-soft">{hint}</span> : null}
      </span>
    </label>
  );
}

function Badge({ tone, children }: { tone: "teal" | "red" | "amber" | "sand"; children: ReactNode }) {
  const cls = {
    teal: "bg-tint-teal text-tint-teal-ink",
    red: "bg-tint-red text-tint-red-ink",
    amber: "bg-tint-amber text-tint-amber-ink",
    sand: "bg-sand text-soft",
  }[tone];
  return <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-extrabold", cls)}>{children}</span>;
}

function blankField(type: FieldType): FormField {
  return {
    id: newFieldId(),
    type,
    label: "",
    help: "",
    required: false,
    perPerson: false,
    image: null,
    options: hasOptions(type)
      ? [
          { id: newFieldId(), label: "Opção 1", image: null },
          { id: newFieldId(), label: "Opção 2", image: null },
        ]
      : [],
  };
}

// ---------------------------------------------------------------------
// Editor
// ---------------------------------------------------------------------

/**
 * Formulário da inscrição, estilo Google Forms. Cada pergunta aparece como
 * prévia; só a que está sendo editada abre. Tudo vai num campo escondido
 * "formFields" (JSON) e o servidor confere de novo.
 */
export function FormBuilder({
  fields,
  setFields,
  canUploadImages,
  askPartySize,
  askFirstTime,
  error,
}: {
  fields: FormField[];
  setFields: Dispatch<SetStateAction<FormField[]>>;
  canUploadImages: boolean;
  askPartySize: boolean;
  askFirstTime: boolean;
  error?: string;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  // Perguntas/opções com o espaço de foto aberto.
  const [photoOpen, setPhotoOpen] = useState<Set<string>>(() => new Set());
  const openPhoto = (id: string) => setPhotoOpen((s) => new Set(s).add(id));

  // "Pergunta 3: escreva a pergunta" (vem do servidor) → destaca a pergunta 3.
  const errorIndex = error ? Number(error.match(/Pergunta (\d+)/)?.[1] ?? 0) - 1 : -1;

  const update = (index: number, patch: Partial<FormField>) =>
    setFields((list) => list.map((f, i) => (i === index ? { ...f, ...patch } : f)));

  function changeType(index: number, type: FieldType) {
    setFields((list) =>
      list.map((f, i) => {
        if (i !== index) return f;
        const keepOptions = hasOptions(type) && f.options.length > 0;
        return {
          ...f,
          type,
          options: keepOptions ? f.options : hasOptions(type) ? blankField(type).options : [],
          required: type === "info" ? false : f.required,
          perPerson: type === "info" ? false : f.perPerson,
        };
      })
    );
  }

  function move(index: number, delta: number) {
    setFields((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      next.splice(index + delta, 0, item);
      return next;
    });
  }

  function duplicate(index: number) {
    const f = fields[index];
    const copy: FormField = {
      ...f,
      id: newFieldId(),
      label: f.label ? `${f.label} (cópia)` : "",
      options: f.options.map((o) => ({ ...o, id: newFieldId() })),
    };
    setFields((list) => [...list.slice(0, index + 1), copy, ...list.slice(index + 1)]);
    setActiveId(copy.id);
  }

  function add(field: FormField) {
    setFields((list) => [...list, field]);
    setActiveId(field.id);
    setAdding(false);
    setTimeout(() => {
      const input = document.getElementById(`${field.id}-label`);
      input?.scrollIntoView({ block: "center", behavior: "smooth" });
      input?.focus({ preventScroll: true });
    }, 60);
  }

  const full = fields.length >= MAX_FIELDS;

  return (
    <div className="flex flex-col gap-5">
      <input type="hidden" name="formFields" value={JSON.stringify(fields)} readOnly />

      <div className="flex flex-col gap-1">
        <p className="text-base font-extrabold">Formulário de inscrição</p>
        <p className="text-sm text-soft">
          Monte como no Google Forms. Do lado direito aparece como a pessoa vai ver.
        </p>
      </div>

      {/* O que sempre vem no formulário + as duas perguntas prontas da igreja. */}
      <div className="flex flex-col gap-2 rounded-2xl bg-sand p-4">
        <p className="label-caps text-soft">Já vem no formulário</p>
        <div className="flex flex-wrap gap-2">
          {["Nome", "WhatsApp"].map((label) => (
            <span
              key={label}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-card px-3 text-sm font-bold"
            >
              <Lock size={13} strokeWidth={2.5} className="text-soft" aria-hidden="true" />
              {label}
              <span className="text-xs font-bold text-soft">sempre</span>
            </span>
          ))}
        </div>
        <div className="mt-1 flex flex-col">
          <Toggle
            name="askPartySize"
            defaultChecked={askPartySize}
            label="Pode levar acompanhantes"
            hint="Pergunta quantas pessoas vêm. Cada uma entra na lista com nome e WhatsApp."
          />
          <Toggle name="askFirstTime" defaultChecked={askFirstTime} label={FIRST_TIME_QUESTION} />
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-3">
        <p className="text-base font-extrabold">
          Suas perguntas
          {fields.length > 0 ? <span className="ml-2 text-sm font-bold text-soft">{fields.length}</span> : null}
        </p>
        {fields.length > 0 ? <p className="text-sm text-soft">Toque em “Editar” pra mudar uma pergunta.</p> : null}
      </div>

      {error ? (
        <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm font-bold text-danger">
          {error}
        </p>
      ) : null}

      {fields.length === 0 && !adding ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-line px-4 py-7 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-tint-teal text-tint-teal-ink">
            <Plus size={22} strokeWidth={2.5} aria-hidden="true" />
          </span>
          <div>
            <p className="font-extrabold">Nenhuma pergunta extra ainda</p>
            <p className="text-sm text-soft">Ex.: tamanho da camisa, uma enquete, restrição alimentar.</p>
          </div>
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-extrabold text-paper"
          >
            <Plus size={16} strokeWidth={2.5} aria-hidden="true" /> Adicionar pergunta
          </button>
        </div>
      ) : null}

      {fields.length > 0 ? (
        <ol className="flex flex-col gap-3">
          {fields.map((field, index) => {
            const active = field.id === activeId;
            const Icon = TYPE_ICONS[field.type];
            const tone = toneOf(field.type);
            const info = field.type === "info";
            const hasError = index === errorIndex;
            const imageCount = (field.image ? 1 : 0) + field.options.filter((o) => o.image).length;

            if (!active) {
              // ------- Prévia (fechada) -------
              return (
                <li
                  key={field.id}
                  className={cn(
                    "flex flex-col gap-3 rounded-2xl border-2 bg-card p-4 sm:flex-row sm:items-start",
                    hasError ? "border-danger" : "border-line"
                  )}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-black text-paper">
                    {index + 1}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 self-start rounded-full px-2.5 py-0.5 text-xs font-extrabold",
                        TONE_CHIP[tone]
                      )}
                    >
                      <Icon size={13} strokeWidth={2.5} aria-hidden="true" />
                      {FIELD_TYPE_INFO[field.type].label}
                    </span>
                    <p className={cn("text-[15px] font-extrabold break-words", !field.label && "text-soft italic")}>
                      {field.label || (info ? "Bloco sem título" : "Pergunta sem texto")}
                    </p>
                    {field.options.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {field.options.slice(0, 8).map((o) => (
                          <span key={o.id} className="rounded-lg border border-line px-2 py-0.5 text-xs font-bold">
                            {o.label}
                          </span>
                        ))}
                        {field.options.length > 8 ? (
                          <span className="px-1 py-0.5 text-xs font-bold text-soft">+{field.options.length - 8}</span>
                        ) : null}
                      </div>
                    ) : null}
                    <div className="flex flex-wrap gap-1.5">
                      {field.required ? <Badge tone="red">Obrigatória</Badge> : null}
                      {field.perPerson ? <Badge tone="teal">Cada pessoa responde</Badge> : null}
                      {imageCount > 0 ? (
                        <Badge tone="amber">{imageCount === 1 ? "Com foto" : `${imageCount} fotos`}</Badge>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 sm:flex-col sm:items-end">
                    <button
                      type="button"
                      onClick={() => setActiveId(field.id)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full border-2 border-ink px-4 text-sm font-extrabold"
                    >
                      <Pencil size={14} strokeWidth={2.5} aria-hidden="true" /> Editar
                      <span className="sr-only"> pergunta {index + 1}</span>
                    </button>
                    <div className="flex">
                      <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className={ghostButton}>
                        <ArrowUp size={14} aria-hidden="true" /> Subir
                      </button>
                      <button
                        type="button"
                        onClick={() => move(index, 1)}
                        disabled={index === fields.length - 1}
                        className={ghostButton}
                      >
                        <ArrowDown size={14} aria-hidden="true" /> Descer
                      </button>
                    </div>
                  </div>
                </li>
              );
            }

            // ------- Editando (aberta) -------
            return (
              <li
                key={field.id}
                className="flex flex-col overflow-hidden rounded-2xl border-2 border-ink bg-card shadow-[0_8px_24px_-12px_rgba(0,0,0,0.25)]"
              >
                <div className="flex flex-col gap-4 border-l-8 border-tint-teal-ink p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-soft">
                      Editando {info ? "o bloco" : "a pergunta"} {index + 1}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_220px]">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor={`${field.id}-label`} className="text-sm font-extrabold">
                        {info ? "Título (opcional)" : "Pergunta"}
                      </label>
                      <input
                        id={`${field.id}-label`}
                        value={field.label}
                        maxLength={200}
                        placeholder={info ? "Ex.: Veja como ficou a camisa" : "Ex.: Qual o tamanho da sua camisa?"}
                        onChange={(e) => update(index, { label: e.target.value })}
                        className={cn(inputClass, "h-13 text-[17px] font-bold")}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor={`${field.id}-type`} className="text-sm font-extrabold">
                        Tipo de resposta
                      </label>
                      <select
                        id={`${field.id}-type`}
                        value={field.type}
                        onChange={(e) => changeType(index, e.target.value as FieldType)}
                        className={cn(inputClass, "h-13")}
                      >
                        {GROUPS.map((g) => (
                          <optgroup key={g.title} label={g.title}>
                            {g.types.map((t) => (
                              <option key={t} value={t}>
                                {FIELD_TYPE_INFO[t].label}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`${field.id}-help`} className="text-sm font-extrabold">
                      {info ? "Texto" : "Explicação"}{" "}
                      {info ? null : <span className="font-bold text-soft">(opcional, aparece em cinza)</span>}
                    </label>
                    <textarea
                      id={`${field.id}-help`}
                      value={field.help}
                      rows={info ? 3 : 1}
                      maxLength={1000}
                      placeholder={
                        info ? "Ex.: A camisa é entregue no dia, na mesa da entrada." : "Ex.: Veja a tabela de medidas na foto."
                      }
                      onChange={(e) => update(index, { help: e.target.value })}
                      className={cn(inputClass, "py-3")}
                    />
                  </div>

                  {/* Foto da pergunta */}
                  {field.image || photoOpen.has(field.id) ? (
                    <div className="flex flex-col gap-1.5">
                      <p className="text-sm font-extrabold">Foto</p>
                      {canUploadImages ? (
                        <ImageDrop value={field.image} pathPrefix="formularios" onChange={(url) => update(index, { image: url })} />
                      ) : field.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={field.image} alt="" className="max-h-48 w-full rounded-2xl object-contain" />
                      ) : null}
                    </div>
                  ) : canUploadImages ? (
                    <button
                      type="button"
                      onClick={() => openPhoto(field.id)}
                      className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl border-2 border-dashed border-line px-4 text-sm font-extrabold text-soft hover:border-ink hover:text-ink"
                    >
                      <ImageIcon size={16} aria-hidden="true" /> Pôr uma foto {info ? "" : "na pergunta"}
                    </button>
                  ) : (
                    <p className="text-sm text-soft">
                      <ImageIcon size={14} className="mr-1 inline" aria-hidden="true" />
                      Quer foto (ex.: da camisa)? Mande pra Mídia pelo WhatsApp que ela coloca.
                    </p>
                  )}

                  {/* Opções */}
                  {hasOptions(field.type) ? (
                    <fieldset className="flex max-w-2xl flex-col gap-2">
                      <legend className="mb-1.5 text-sm font-extrabold">Opções</legend>
                      {field.options.map((option, oi) => {
                        const setOption = (patch: Partial<typeof option>) =>
                          update(index, { options: field.options.map((o, j) => (j === oi ? { ...o, ...patch } : o)) });
                        const showPhoto = !!option.image || photoOpen.has(option.id);
                        return (
                          <div key={option.id} className="flex flex-col gap-2">
                            <div className="flex items-center gap-2">
                              <span aria-hidden="true" className="flex w-6 shrink-0 justify-center text-soft">
                                {field.type === "single" ? (
                                  <span className="size-4 rounded-full border-2 border-current" />
                                ) : field.type === "multiple" ? (
                                  <span className="size-4 rounded-[4px] border-2 border-current" />
                                ) : (
                                  <span className="text-sm font-bold">{oi + 1}.</span>
                                )}
                              </span>
                              <label htmlFor={`${option.id}-label`} className="sr-only">
                                Opção {oi + 1}
                              </label>
                              <input
                                id={`${option.id}-label`}
                                value={option.label}
                                maxLength={120}
                                onChange={(e) => setOption({ label: e.target.value })}
                                className={cn(inputClass, "h-11 min-w-0 flex-1")}
                              />
                              {canUploadImages && !showPhoto ? (
                                <button type="button" onClick={() => openPhoto(option.id)} className={ghostButton}>
                                  <ImageIcon size={14} aria-hidden="true" /> Foto
                                  <span className="sr-only"> da opção {option.label}</span>
                                </button>
                              ) : null}
                              <button
                                type="button"
                                disabled={field.options.length <= 1}
                                onClick={() => update(index, { options: field.options.filter((_, j) => j !== oi) })}
                                className={cn(ghostButton, "hover:text-danger")}
                              >
                                <X size={14} aria-hidden="true" /> Tirar
                                <span className="sr-only"> opção {option.label}</span>
                              </button>
                            </div>
                            {showPhoto ? (
                              <div className="ml-8 max-w-xs">
                                {canUploadImages ? (
                                  <ImageDrop value={option.image} pathPrefix="formularios" onChange={(url) => setOption({ image: url })} />
                                ) : option.image ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={option.image} alt="" className="h-20 rounded-xl object-cover" />
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                      <button
                        type="button"
                        disabled={field.options.length >= MAX_OPTIONS}
                        onClick={() =>
                          update(index, {
                            options: [...field.options, { id: newFieldId(), label: `Opção ${field.options.length + 1}`, image: null }],
                          })
                        }
                        className="ml-8 inline-flex min-h-11 items-center gap-2 self-start rounded-xl border-2 border-dashed border-line px-4 text-sm font-extrabold text-soft hover:border-ink hover:text-ink disabled:opacity-40"
                      >
                        <Plus size={16} aria-hidden="true" /> Adicionar opção
                      </button>
                    </fieldset>
                  ) : null}
                </div>

                {/* Barra de baixo, como no Google Forms */}
                <div className="flex flex-col gap-3 border-t border-line bg-paper px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
                  {!info ? (
                    <div className="flex flex-col gap-x-6 sm:flex-row">
                      <Toggle
                        checked={field.required}
                        onChange={(checked) => update(index, { required: checked })}
                        label="Obrigatória"
                      />
                      <Toggle
                        checked={field.perPerson}
                        onChange={(checked) => update(index, { perPerson: checked })}
                        label={
                          <span className="inline-flex items-center gap-1.5">
                            <Users size={15} aria-hidden="true" /> Cada pessoa responde
                          </span>
                        }
                        hint="Acompanhantes também (ex.: camisa)"
                      />
                    </div>
                  ) : (
                    <span />
                  )}
                  <div className="flex flex-wrap items-center gap-1">
                    <button type="button" onClick={() => duplicate(index)} disabled={full} className={ghostButton}>
                      <Copy size={14} aria-hidden="true" /> Duplicar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFields((list) => list.filter((_, i) => i !== index));
                        setActiveId(null);
                      }}
                      className={cn(ghostButton, "hover:text-danger")}
                    >
                      <Trash2 size={14} aria-hidden="true" /> Excluir
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveId(null)}
                      className="ml-1 inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-extrabold text-paper"
                    >
                      <Check size={16} strokeWidth={2.5} aria-hidden="true" /> Pronto
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      ) : null}

      {/* Adicionar pergunta */}
      {full ? (
        <p className="text-sm text-soft">Chegou no limite de {MAX_FIELDS} perguntas.</p>
      ) : adding ? (
        <div className="flex flex-col gap-5 rounded-2xl border-2 border-ink bg-card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-base font-extrabold">Nova pergunta</p>
            <button type="button" onClick={() => setAdding(false)} className={ghostButton}>
              <X size={14} aria-hidden="true" /> Fechar
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-sm font-extrabold">
              Mais rápido: use um modelo pronto <span className="font-bold text-soft">(dá pra mudar depois)</span>
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {FIELD_TEMPLATES.map((t) => {
                const meta = TEMPLATE_INFO[t.key];
                const Icon = meta?.icon ?? Plus;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => add(t.build())}
                    className="flex min-h-16 items-center gap-3 rounded-xl border-2 border-line bg-card px-3 py-2.5 text-left hover:border-ink hover:bg-sand"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-tint-green text-tint-green-ink">
                      <Icon size={18} strokeWidth={2} aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-sm font-extrabold">{t.label}</span>
                      {meta ? <span className="block text-xs text-soft">{meta.desc}</span> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-line pt-4">
            <p className="text-sm font-extrabold">Ou crie do zero: como a pessoa vai responder?</p>
            {GROUPS.map((group) => (
              <div key={group.title} className="flex flex-col gap-2">
                <p className="text-sm">
                  <span className="font-extrabold">{group.title}</span>{" "}
                  <span className="text-soft">· {group.hint}</span>
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {group.types.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => add(blankField(t))}
                      className="flex min-h-16 items-center gap-3 rounded-xl border-2 border-line bg-card p-2 pr-3 text-left hover:border-ink hover:bg-sand"
                    >
                      <TypeMock type={t} />
                      <span>
                        <span className="block text-sm font-extrabold">{FIELD_TYPE_INFO[t].label}</span>
                        <span className="block text-xs text-soft">{FIELD_TYPE_INFO[t].hint}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : fields.length > 0 ? (
        <button
          type="button"
          onClick={() => {
            setAdding(true);
            setActiveId(null);
          }}
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink/40 text-[15px] font-extrabold hover:border-ink hover:bg-sand"
        >
          <Plus size={18} strokeWidth={2.5} aria-hidden="true" /> Adicionar pergunta
        </button>
      ) : null}

      {fields.length > 0 ? (
        <p className="text-sm text-soft">
          Mudou uma pergunta com gente já inscrita? As respostas antigas continuam. Se excluir a pergunta, ela some da
          lista e da planilha.
        </p>
      ) : null}
    </div>
  );
}
