import { describe, expect, it } from "vitest";
import {
  formImages,
  formatAnswer,
  keepOnlyImages,
  matchesAnswer,
  parseFormFieldsInput,
  readAnswers,
  readFormFields,
  summarizeAnswers,
  withGroupAnswers,
  type FormField,
} from "./event-form";

const shirt: FormField = {
  id: "camisa01",
  type: "single",
  label: "Tamanho da camisa",
  help: "",
  required: true,
  perPerson: true,
  image: "https://x.public.blob.vercel-storage.com/camisa.jpg",
  options: [
    { id: "optp0001", label: "P", image: null },
    { id: "optm0001", label: "M", image: "https://x.public.blob.vercel-storage.com/m.jpg" },
  ],
};
const poll: FormField = {
  id: "enquete1",
  type: "multiple",
  label: "Quais dias?",
  help: "",
  required: false,
  perPerson: false,
  image: null,
  options: [
    { id: "sab00001", label: "Sábado", image: null },
    { id: "dom00001", label: "Domingo", image: null },
  ],
};
const age: FormField = { ...poll, id: "idade001", type: "number", label: "Idade", required: true, perPerson: true, options: [] };
const yes: FormField = { ...poll, id: "simnao01", type: "yes_no", label: "Precisa de carona?", options: [] };
const fields = [shirt, poll, age, yes];

function form(entries: [string, string][]) {
  return { getAll: (name: string) => entries.filter(([k]) => k === name).map(([, v]) => v) };
}

describe("parseFormFieldsInput", () => {
  it("aceita perguntas válidas e limpa opções de quem não tem", () => {
    const r = parseFormFieldsInput(JSON.stringify([{ ...age, options: [{ id: "abcd1234", label: "x" }] }]));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.fields[0].options).toHaveLength(0);
  });
  it("diz qual pergunta está sem texto", () => {
    const r = parseFormFieldsInput(JSON.stringify([shirt, { ...poll, label: "" }]));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("Pergunta 2");
  });
  it("recusa escolha sem opções e opção repetida", () => {
    expect(parseFormFieldsInput(JSON.stringify([{ ...poll, options: [] }])).ok).toBe(false);
    const dup = { ...poll, options: [poll.options[0], { ...poll.options[1], label: "sábado" }] };
    expect(parseFormFieldsInput(JSON.stringify([dup])).ok).toBe(false);
  });
  it("recusa imagem que não é endereço válido", () => {
    expect(parseFormFieldsInput(JSON.stringify([{ ...shirt, image: "javascript:alert(1)" }])).ok).toBe(false);
  });
  it("bloco informativo nunca é obrigatório", () => {
    const r = parseFormFieldsInput(JSON.stringify([{ ...poll, type: "info", required: true, perPerson: true }]));
    expect(r.ok && r.fields[0].required).toBe(false);
  });
  it("JSON quebrado vira erro, não exceção", () => {
    expect(parseFormFieldsInput("{oops").ok).toBe(false);
  });
  it("readFormFields devolve [] pra lixo no banco", () => {
    expect(readFormFields({ nope: 1 })).toEqual([]);
  });
});

describe("readAnswers", () => {
  it("lê as respostas de quem inscreve", () => {
    const { answers, errors } = readAnswers(
      fields,
      form([
        ["q_camisa01", "optm0001"],
        ["q_enquete1", "sab00001"],
        ["q_enquete1", "dom00001"],
        ["q_idade001", "34"],
        ["q_simnao01", "sim"],
      ])
    );
    expect(errors).toEqual({});
    expect(answers).toEqual({ camisa01: "optm0001", enquete1: ["sab00001", "dom00001"], idade001: 34, simnao01: true });
  });
  it("aponta obrigatórias em branco e opção inventada", () => {
    const { errors } = readAnswers(fields, form([["q_camisa01", "hacker99"]]));
    expect(errors.q_camisa01).toBe("Escolha uma das opções");
    expect(errors.q_idade001).toBe("Responda esta pergunta");
    expect(errors.q_enquete1).toBe(undefined); // opcional
  });
  it("acompanhante só responde as perguntas 'pra cada pessoa'", () => {
    const { answers, errors } = readAnswers(fields, form([["companion2_q_camisa01", "optp0001"]]), 2);
    expect(answers).toEqual({ camisa01: "optp0001" });
    expect(Object.keys(errors)).toEqual(["companion2_q_idade001"]);
  });
  it("número com vírgula e texto no lugar de número", () => {
    expect(readAnswers([age], form([["q_idade001", "1,5"]])).answers.idade001).toBe(1.5);
    expect(readAnswers([age], form([["q_idade001", "dez"]])).errors.q_idade001).toBe("Digite só números");
  });
});

describe("formatAnswer / resumo / filtro", () => {
  it("mostra o texto das opções", () => {
    expect(formatAnswer(shirt, "optm0001")).toBe("M");
    expect(formatAnswer(poll, ["sab00001", "dom00001"])).toBe("Sábado, Domingo");
    expect(formatAnswer(yes, false)).toBe("Não");
    expect(formatAnswer(shirt, "sumiu123")).toBe("(opção removida)");
    expect(formatAnswer(shirt, undefined)).toBe("");
  });
  it("conta quantos escolheram cada opção", () => {
    const rows = [
      { answers: { camisa01: "optm0001", simnao01: true } },
      { answers: { camisa01: "optm0001" } },
      { answers: { camisa01: "optp0001", simnao01: false } },
      { answers: {} },
    ];
    const summary = summarizeAnswers(fields, rows);
    const s = summary.find((x) => x.field.id === "camisa01")!;
    expect(s.total).toBe(3);
    expect(s.rows.map((r) => r.count)).toEqual([1, 2]);
    expect(summary.find((x) => x.field.id === "simnao01")!.rows.map((r) => r.count)).toEqual([1, 1]);
    expect(summary.some((x) => x.field.id === "idade001")).toBe(false);
  });
  it("acompanhante herda as respostas que não são por pessoa", () => {
    const rows = withGroupAnswers(fields, [
      { id: "a", groupLeaderId: null, answers: { camisa01: "optm0001", simnao01: true } },
      { id: "b", groupLeaderId: "a", answers: {} },
    ]);
    const summary = summarizeAnswers(fields, rows);
    const total = (id: string) => summary.find((x) => x.field.id === id)!.total;
    expect(total("camisa01")).toBe(1); // camisa é "por pessoa": acompanhante responde a sua
    expect(total("simnao01")).toBe(yes.perPerson ? 1 : 2);
  });
  it("filtra por resposta", () => {
    expect(matchesAnswer(shirt, { camisa01: "optm0001" }, "optm0001")).toBe(true);
    expect(matchesAnswer(poll, { enquete1: ["dom00001"] }, "dom00001")).toBe(true);
    expect(matchesAnswer(yes, { simnao01: false }, "nao")).toBe(true);
    expect(matchesAnswer(yes, {}, "nao")).toBe(false);
  });
});

describe("imagens", () => {
  it("líder não consegue pôr imagem nova, só manter as que já estavam", () => {
    const allowed = formImages([shirt]);
    const edited = [{ ...shirt, image: "https://evil.example/x.jpg" }, { ...poll, image: shirt.image }];
    const kept = keepOnlyImages(edited, allowed);
    expect(kept[0].image).toBeNull();
    expect(kept[1].image).toBe(shirt.image);
    expect(kept[0].options[1].image).toBe(shirt.options[1].image);
  });
});
