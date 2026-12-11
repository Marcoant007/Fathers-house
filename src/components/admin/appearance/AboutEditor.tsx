"use client";
import { useState } from "react";
import { ABOUT_MODELS, moveItem, newAboutSection } from "@/lib/page-appearance";
import { SECTION_KINDS, SECTION_LABELS, type AboutAppearance, type AboutSection } from "@/lib/schemas/page-appearance";
import { ModelPicker } from "./ModelPicker";
import { CheckField, MoveButtons, PhotoField, TextField } from "./EditorFields";
import { AboutSectionFields } from "./AboutSectionFields";

export function AboutEditor({ value, onChange, onExample }: { value: AboutAppearance; onChange: (value: AboutAppearance) => void; onExample?: (model: AboutAppearance["model"]) => void }) {
  const [kind, setKind] = useState<AboutSection["kind"]>("history");
  return <div className="flex flex-col gap-6">
    <ModelPicker label="Modelo do Quem somos" models={ABOUT_MODELS} value={value.model} onChange={(model) => onChange({ ...value, model })} onExample={onExample} />
    <p className="text-sm text-soft">Todos os modelos usam as seções abaixo, na ordem escolhida. A troca de modelo preserva textos, fotografias e seções ocultas. Cadastre somente informações confirmadas pela igreja.</p>
    <TextField label="Chamada acima do título" value={value.eyebrow} maxLength={100} onChange={(eyebrow) => onChange({ ...value, eyebrow })} />
    <TextField label="Título principal" value={value.title} maxLength={200} onChange={(title) => onChange({ ...value, title })} />
    <TextField label="Texto de apresentação" value={value.introduction} maxLength={4000} multiline onChange={(introduction) => onChange({ ...value, introduction })} />
    {value.model !== "institutional" ? <>
      <PhotoField label={value.model === "leadership" ? "Fotografia principal da liderança" : "Fotografia principal"} value={value.image} onChange={(image) => onChange({ ...value, image })} />
      <TextField label="Descrição acessível da fotografia principal" value={value.alt} maxLength={300} onChange={(alt) => onChange({ ...value, alt })} />
    </> : null}
    <h2 className="text-lg font-extrabold">Seções da página</h2>
    <p className="text-sm text-soft">Use “Exibir seção” para ocultar sem perder o conteúdo. Subir e descer também funcionam pelo teclado.</p>
    {value.sections.map((section, index) => <details key={section.id} className="rounded-2xl border border-line bg-card p-5">
      <summary className="cursor-pointer py-2 font-extrabold">{index + 1}. {section.title || SECTION_LABELS[section.kind]}{section.visible ? "" : " (oculta)"}</summary>
      <div className="mt-4 flex flex-col gap-5">
        <MoveButtons label={`seção ${index + 1}`} index={index} count={value.sections.length} onMove={(d) => onChange({ ...value, sections: moveItem(value.sections, index, d) })} onRemove={() => onChange({ ...value, sections: value.sections.filter((s) => s.id !== section.id) })} />
        <CheckField label="Exibir seção" checked={section.visible} onChange={(visible) => onChange({ ...value, sections: value.sections.map((s) => s.id === section.id ? { ...s, visible } : s) })} />
        <TextField label="Título da seção" value={section.title} maxLength={200} onChange={(title) => onChange({ ...value, sections: value.sections.map((s) => s.id === section.id ? { ...s, title } : s) })} />
        <AboutSectionFields section={section} onChange={(updated) => onChange({ ...value, sections: value.sections.map((s) => s.id === section.id ? updated : s) })} />
      </div>
    </details>)}
    <div className="flex flex-col gap-3 rounded-2xl bg-sand p-5">
      <label className="flex flex-col gap-2 text-sm font-bold">Nova seção<select aria-label="Nova seção" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className="min-h-11 rounded-xl border border-line bg-card p-3">{SECTION_KINDS.map((key) => <option key={key} value={key}>{SECTION_LABELS[key]}</option>)}</select></label>
      <button type="button" disabled={value.sections.length >= 20} onClick={() => onChange({ ...value, sections: [...value.sections, newAboutSection(kind, crypto.randomUUID())] })} className="min-h-11 rounded-full border-2 border-ink px-5 font-bold disabled:opacity-50">Adicionar seção ({value.sections.length}/20)</button>
    </div>
  </div>;
}
