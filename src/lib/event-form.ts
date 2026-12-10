// Formulário personalizado da inscrição (estilo Google Forms).
// A configuração fica em events.form_fields (JSON) e as respostas em
// event_registrations.answers, por id da pergunta. Funções puras: usadas no
// painel (editor), no site (formulário) e no servidor (validação).
import { z } from "zod";
import { isImagePath } from "@/lib/schemas/image-path";

export const FIELD_TYPES = [
  "short_text",
  "long_text",
  "single",
  "multiple",
  "dropdown",
  "number",
  "date",
  "yes_no",
  "info",
] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export const FIELD_TYPE_INFO: Record<FieldType, { label: string; hint: string }> = {
  short_text: { label: "Resposta curta", hint: "Uma linha. Ex.: nome do responsável, cidade." },
  long_text: { label: "Parágrafo", hint: "Texto livre, várias linhas. Ex.: alguma observação?" },
  single: { label: "Múltipla escolha", hint: "Escolhe uma opção. Ex.: tamanho da camisa, enquete." },
  multiple: { label: "Caixas de seleção", hint: "Pode marcar várias. Ex.: em quais dias você vem?" },
  dropdown: { label: "Lista suspensa", hint: "Escolhe uma, numa lista que abre. Bom pra muitas opções." },
  number: { label: "Número", hint: "Só números. Ex.: idade." },
  date: { label: "Data", hint: "Escolhe um dia. Ex.: data de nascimento." },
  yes_no: { label: "Sim ou não", hint: "Duas opções: Sim e Não." },
  info: { label: "Texto ou foto (sem resposta)", hint: "Só pra mostrar algo: um aviso, a foto da camisa…" },
};

/** Tipos com lista de opções. */
export const CHOICE_TYPES: readonly FieldType[] = ["single", "multiple", "dropdown"];
export const hasOptions = (type: FieldType) => CHOICE_TYPES.includes(type);

export const MAX_FIELDS = 30;
export const MAX_OPTIONS = 30;
const MAX_SHORT = 200;
const MAX_LONG = 2000;

const id = z.string().regex(/^[a-z0-9]{4,16}$/, "Id inválido");
const image = z
  .string()
  .trim()
  .max(2048)
  .refine(isImagePath, "Imagem inválida")
  .nullable()
  .optional()
  .transform((v) => v || null);

const optionSchema = z.object({
  id,
  label: z.string().trim().min(1, "Opção sem texto").max(120, "Opção muito longa"),
  image,
});

export const formFieldSchema = z
  .object({
    id,
    type: z.enum(FIELD_TYPES),
    label: z.string().trim().max(200, "Pergunta muito longa"),
    help: z
      .string()
      .trim()
      .max(1000, "Explicação muito longa")
      .optional()
      .transform((v) => v || ""),
    required: z.boolean().default(false),
    perPerson: z.boolean().default(false),
    image,
    options: z.array(optionSchema).max(MAX_OPTIONS, `No máximo ${MAX_OPTIONS} opções`).default([]),
  })
  .superRefine((f, ctx) => {
    if (f.type !== "info" && f.label.length === 0) {
      ctx.addIssue({ code: "custom", path: ["label"], message: "Escreva a pergunta" });
    }
    if (f.type === "info" && !f.label && !f.help && !f.image) {
      ctx.addIssue({ code: "custom", path: ["label"], message: "Escreva um texto ou coloque uma foto" });
    }
    if (hasOptions(f.type) && f.options.length < 1) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "Coloque pelo menos uma opção" });
    }
    const labels = f.options.map((o) => o.label.toLowerCase());
    if (new Set(labels).size !== labels.length) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "Tem opção repetida" });
    }
  })
  .transform((f) => ({
    ...f,
    // Só pergunta com opções guarda opções; "info" nunca é obrigatória nem por pessoa.
    options: hasOptions(f.type) ? f.options : [],
    required: f.type === "info" ? false : f.required,
    perPerson: f.type === "info" ? false : f.perPerson,
  }));

export type FormField = z.output<typeof formFieldSchema>;
export type FormFieldOption = FormField["options"][number];

export const formFieldsSchema = z.array(formFieldSchema).max(MAX_FIELDS, `No máximo ${MAX_FIELDS} perguntas`);

/** Lê o que está no banco sem quebrar a página se algo estiver fora do formato. */
export function readFormFields(value: unknown): FormField[] {
  const parsed = formFieldsSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

/** Id curto e aleatório (pergunta ou opção). */
export function newFieldId(): string {
  return Math.random().toString(36).slice(2, 10).padEnd(8, "0");
}

/** Imagens usadas pelas perguntas (pra apagar do Blob o que saiu e travar upload de líder). */
export function formImages(fields: FormField[]): Set<string> {
  const out = new Set<string>();
  for (const f of fields) {
    if (f.image) out.add(f.image);
    for (const o of f.options) if (o.image) out.add(o.image);
  }
  return out;
}

/** Tira imagens que não estão em `allowed` (líder não sobe imagem: só mantém as que a Mídia pôs). */
export function keepOnlyImages(fields: FormField[], allowed: Set<string>): FormField[] {
  const ok = (v: string | null) => (v && allowed.has(v) ? v : null);
  return fields.map((f) => ({ ...f, image: ok(f.image), options: f.options.map((o) => ({ ...o, image: ok(o.image) })) }));
}

// ---------------------------------------------------------------------
// Respostas
// ---------------------------------------------------------------------

export type AnswerValue = string | string[] | number | boolean;
export type Answers = Record<string, AnswerValue>;

/** Nome do campo no <form>: "q_<id>" pra quem inscreve, "companion2_q_<id>" pra 2ª pessoa. */
export function answerInputName(fieldId: string, person = 1): string {
  return person === 1 ? `q_${fieldId}` : `companion${person}_q_${fieldId}`;
}

/** Perguntas que aparecem pra quem inscreve (todas) ou pra cada acompanhante (só as "por pessoa"). */
export function fieldsFor(fields: FormField[], person: number): FormField[] {
  return person === 1 ? fields : fields.filter((f) => f.perPerson);
}

/**
 * Acompanhante só responde as perguntas "pra cada pessoa"; nas outras (ex.:
 * horário) vale a resposta de quem fez a inscrição do grupo. Devolve cada
 * inscrição com as respostas já completadas assim, pra resumo, filtro, lista
 * e planilha contarem o grupo todo.
 */
export function withGroupAnswers<T extends { id: string; groupLeaderId: string | null; answers: unknown }>(
  fields: FormField[],
  rows: T[]
): T[] {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const shared = fields.filter((f) => !f.perPerson).map((f) => f.id);
  return rows.map((r) => {
    const leader = r.groupLeaderId ? byId.get(r.groupLeaderId) : undefined;
    if (!leader) return r;
    const own = readAnswersJson(r.answers);
    const leaderAnswers = readAnswersJson(leader.answers);
    const inherited: Answers = {};
    for (const id of shared) {
      if (own[id] === undefined && leaderAnswers[id] !== undefined) inherited[id] = leaderAnswers[id];
    }
    return Object.keys(inherited).length > 0 ? { ...r, answers: { ...inherited, ...own } } : r;
  });
}

type FormLike = { getAll(name: string): FormDataEntryValue[] };

/**
 * Lê e confere as respostas de uma pessoa. Erros vêm com o nome do campo no
 * formulário (pra aparecer embaixo da pergunta certa).
 */
export function readAnswers(
  fields: FormField[],
  form: FormLike,
  person = 1
): { answers: Answers; errors: Record<string, string> } {
  const answers: Answers = {};
  const errors: Record<string, string> = {};
  for (const f of fieldsFor(fields, person)) {
    if (f.type === "info") continue;
    const name = answerInputName(f.id, person);
    const raw = form.getAll(name).map((v) => (typeof v === "string" ? v.trim() : ""));
    const first = raw[0] ?? "";
    const missing = () => {
      if (f.required) errors[name] = f.type === "multiple" ? "Marque pelo menos uma opção" : "Responda esta pergunta";
    };

    switch (f.type) {
      case "short_text":
      case "long_text": {
        const max = f.type === "short_text" ? MAX_SHORT : MAX_LONG;
        if (!first) missing();
        else if (first.length > max) errors[name] = `Use no máximo ${max} letras`;
        else answers[f.id] = first;
        break;
      }
      case "single":
      case "dropdown": {
        if (!first) missing();
        else if (!f.options.some((o) => o.id === first)) errors[name] = "Escolha uma das opções";
        else answers[f.id] = first;
        break;
      }
      case "multiple": {
        const valid = new Set(f.options.map((o) => o.id));
        const chosen = [...new Set(raw.filter((v) => valid.has(v)))];
        if (chosen.length === 0) missing();
        else answers[f.id] = chosen;
        break;
      }
      case "number": {
        if (!first) missing();
        else {
          const n = Number(first.replace(",", "."));
          if (!Number.isFinite(n) || Math.abs(n) > 1e9) errors[name] = "Digite só números";
          else answers[f.id] = n;
        }
        break;
      }
      case "date": {
        if (!first) missing();
        else if (!/^\d{4}-\d{2}-\d{2}$/.test(first) || Number.isNaN(Date.parse(`${first}T12:00:00Z`)))
          errors[name] = "Data inválida";
        else answers[f.id] = first;
        break;
      }
      case "yes_no": {
        if (first === "sim" || first === "nao") answers[f.id] = first === "sim";
        else missing();
        break;
      }
    }
  }
  return { answers, errors };
}

const dateBR = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

/** Resposta em texto, pra lista do painel e planilha. "" = não respondeu. */
export function formatAnswer(field: FormField, value: AnswerValue | undefined): string {
  if (value === undefined || value === null || value === "") return "";
  const optionLabel = (optionId: string) => field.options.find((o) => o.id === optionId)?.label ?? "(opção removida)";
  switch (field.type) {
    case "single":
    case "dropdown":
      return typeof value === "string" ? optionLabel(value) : "";
    case "multiple":
      return Array.isArray(value) ? value.map(optionLabel).join(", ") : "";
    case "yes_no":
      return value === true ? "Sim" : value === false ? "Não" : "";
    case "number":
      return typeof value === "number" ? value.toLocaleString("pt-BR") : String(value);
    case "date":
      return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? dateBR(value) : String(value);
    case "info":
      return "";
    default:
      return String(value);
  }
}

/** Perguntas que têm resposta (tudo menos "info"). */
export const answerableFields = (fields: FormField[]) => fields.filter((f) => f.type !== "info");

export function readAnswersJson(value: unknown): Answers {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Answers) : {};
}

export type SummaryRow = { key: string; label: string; count: number };

/**
 * Resumo tipo "Respostas" do Google Forms, pras perguntas de escolha e sim/não:
 * quantas pessoas escolheram cada opção (ex.: 12 camisas P, 20 M).
 */
export function summarizeAnswers(
  fields: FormField[],
  rows: { answers: unknown }[]
): { field: FormField; total: number; rows: SummaryRow[] }[] {
  const out: { field: FormField; total: number; rows: SummaryRow[] }[] = [];
  for (const f of fields) {
    if (!hasOptions(f.type) && f.type !== "yes_no") continue;
    const options: SummaryRow[] =
      f.type === "yes_no"
        ? [
            { key: "sim", label: "Sim", count: 0 },
            { key: "nao", label: "Não", count: 0 },
          ]
        : f.options.map((o) => ({ key: o.id, label: o.label, count: 0 }));
    let total = 0;
    for (const r of rows) {
      const v = readAnswersJson(r.answers)[f.id];
      const keys =
        f.type === "yes_no"
          ? typeof v === "boolean"
            ? [v ? "sim" : "nao"]
            : []
          : Array.isArray(v)
            ? v
            : typeof v === "string"
              ? [v]
              : [];
      if (keys.length > 0) total++;
      for (const k of keys) {
        const row = options.find((o) => o.key === k);
        if (row) row.count++;
      }
    }
    out.push({ field: f, total, rows: options });
  }
  return out;
}

/** Filtro da lista por resposta: "?resposta=<idPergunta>.<idOpção|sim|nao>". */
export function matchesAnswer(field: FormField, answers: unknown, key: string): boolean {
  const v = readAnswersJson(answers)[field.id];
  if (field.type === "yes_no") return typeof v === "boolean" && (v ? "sim" : "nao") === key;
  if (Array.isArray(v)) return v.includes(key);
  return v === key;
}

// ---------------------------------------------------------------------
// Modelos prontos (pra quem não quer montar do zero)
// ---------------------------------------------------------------------

export type FieldTemplate = { key: string; label: string; build: () => FormField };

const opts = (...labels: string[]) => labels.map((label) => ({ id: newFieldId(), label, image: null }));

export const FIELD_TEMPLATES: FieldTemplate[] = [
  {
    key: "camisa",
    label: "Tamanho da camisa",
    build: () => ({
      id: newFieldId(),
      type: "single",
      label: "Tamanho da camisa",
      help: "",
      required: true,
      perPerson: true,
      image: null,
      options: opts("PP", "P", "M", "G", "GG", "XG", "Infantil"),
    }),
  },
  {
    key: "alimentacao",
    label: "Restrição alimentar",
    build: () => ({
      id: newFieldId(),
      type: "short_text",
      label: "Tem alguma restrição alimentar ou alergia?",
      help: "Se não tiver, deixe em branco.",
      required: false,
      perPerson: true,
      image: null,
      options: [],
    }),
  },
  {
    key: "idade",
    label: "Idade",
    build: () => ({
      id: newFieldId(),
      type: "number",
      label: "Idade",
      help: "",
      required: true,
      perPerson: true,
      image: null,
      options: [],
    }),
  },
  {
    key: "enquete",
    label: "Enquete",
    build: () => ({
      id: newFieldId(),
      type: "single",
      label: "Qual horário fica melhor pra você?",
      help: "",
      required: false,
      perPerson: false,
      image: null,
      options: opts("Manhã", "Tarde", "Noite"),
    }),
  },
];

/**
 * Lê o JSON que o editor de perguntas manda no formulário do evento.
 * O erro diz qual pergunta está com problema ("Pergunta 3: escreva a pergunta").
 */
export function parseFormFieldsInput(json: string): { ok: true; fields: FormField[] } | { ok: false; error: string } {
  let value: unknown;
  try {
    value = JSON.parse(json || "[]");
  } catch {
    return { ok: false, error: "Não deu pra ler as perguntas do formulário. Recarregue a página." };
  }
  const parsed = formFieldsSchema.safeParse(value);
  if (parsed.success) {
    const ids = parsed.data.map((f) => f.id);
    if (new Set(ids).size !== ids.length) return { ok: false, error: "Tem pergunta repetida. Recarregue a página." };
    return { ok: true, fields: parsed.data };
  }
  const issue = parsed.error.issues[0];
  const index = typeof issue.path[0] === "number" ? issue.path[0] : null;
  return { ok: false, error: index === null ? issue.message : `Pergunta ${index + 1}: ${issue.message}` };
}
