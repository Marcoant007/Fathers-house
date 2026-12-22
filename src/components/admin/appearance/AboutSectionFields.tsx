"use client";
import { useId } from "react";
import type { AboutSection } from "@/lib/schemas/page-appearance";
import { moveItem } from "@/lib/page-appearance";
import { CheckField, MoveButtons, PhotoField, TextField, VideoField } from "./EditorFields";

export function AboutSectionFields({ section, onChange }: { section: AboutSection; onChange: (value: AboutSection) => void }) {
  const rolesId = useId();
  switch (section.kind) {
    case "verse": return <>
      <TextField label="Texto do versículo" value={section.text} maxLength={2000} multiline onChange={(text) => onChange({ ...section, text })} />
      <TextField label="Referência bíblica" value={section.reference} maxLength={200} onChange={(reference) => onChange({ ...section, reference })} />
    </>;
    case "video": return <>
      <VideoField label="Vídeo institucional" value={section.src} onChange={(src) => onChange({ ...section, src })} />
      <PhotoField label="Capa do vídeo" value={section.poster} onChange={(poster) => onChange({ ...section, poster })} />
    </>;
    case "gallery": return <>
      {section.images.map((image, index) => <fieldset key={image.id} className="flex flex-col gap-4 rounded-xl border border-line p-4">
        <legend className="px-2 font-bold">Fotografia {index + 1}</legend>
        <MoveButtons label={`fotografia ${index + 1}`} index={index} count={section.images.length} onMove={(d) => onChange({ ...section, images: moveItem(section.images, index, d) })} onRemove={() => onChange({ ...section, images: section.images.filter((p) => p.id !== image.id) })} />
        <PhotoField label="Imagem" value={image.src} onChange={(src) => onChange({ ...section, images: section.images.map((p) => p.id === image.id ? { ...p, src } : p) })} />
        <TextField label="Descrição acessível da fotografia" value={image.alt} maxLength={300} onChange={(alt) => onChange({ ...section, images: section.images.map((p) => p.id === image.id ? { ...p, alt } : p) })} />
      </fieldset>)}
      <button type="button" disabled={section.images.length >= 20} onClick={() => onChange({ ...section, images: [...section.images, { id: crypto.randomUUID(), src: "", alt: "" }] })} className="min-h-11 rounded-full border border-ink px-5 font-bold disabled:opacity-50">Adicionar fotografia</button>
    </>;
    case "timeline": return <>
      {section.events.map((event, index) => {
        const patch = (data: Partial<typeof event>) => onChange({ ...section, events: section.events.map((item) => item.id === event.id ? { ...item, ...data } : item) });
        return <fieldset key={event.id} className="flex flex-col gap-4 rounded-xl border border-line p-4">
          <legend className="px-2 font-bold">Acontecimento {index + 1}</legend>
          <MoveButtons label={`acontecimento ${index + 1}`} index={index} count={section.events.length} onMove={(d) => onChange({ ...section, events: moveItem(section.events, index, d) })} onRemove={() => onChange({ ...section, events: section.events.filter((p) => p.id !== event.id) })} />
          <TextField label="Ano ou período" value={event.year} maxLength={20} onChange={(year) => patch({ year })} />
          <TextField label="Título do acontecimento" value={event.title} maxLength={200} onChange={(title) => patch({ title })} />
          <TextField label="Descrição do acontecimento" value={event.description} maxLength={4000} multiline onChange={(description) => patch({ description })} />
          <PhotoField label="Fotografia do acontecimento" value={event.image} onChange={(image) => patch({ image })} />
        </fieldset>;
      })}
      <button type="button" disabled={section.events.length >= 40} onClick={() => onChange({ ...section, events: [...section.events, { id: crypto.randomUUID(), year: "", title: "", description: "", image: "" }] })} className="min-h-11 rounded-full border border-ink px-5 font-bold disabled:opacity-50">Adicionar acontecimento</button>
    </>;
    case "leadership": return <>
      <p className="text-sm leading-relaxed text-soft">Use uma foto 3×4 com o rosto centralizado. O carrossel segue a ordem dos perfis com nome e mostra a função abaixo do retrato. O destaque adiciona um contorno na cor do site.</p>
      <datalist id={rolesId}>
        {["Pastor sênior e presidente", "Pastor sênior", "Pastora sênior", "Presidente", "Vice-presidente", "Pastor auxiliar", "Pastora auxiliar"].map((role) => <option key={role} value={role} />)}
      </datalist>
      <TextField label="Apresentação / mensagem pastoral" value={section.text} multiline onChange={(text) => onChange({ ...section, text })} />
      <VideoField label="Vídeo de apresentação (opcional)" value={section.video} onChange={(video) => onChange({ ...section, video })} />
      {section.people.map((person, index) => {
        const patch = (data: Partial<typeof person>) => onChange({ ...section, people: section.people.map((item) => item.id === person.id ? { ...item, ...data } : item) });
        return <fieldset key={person.id} className="flex min-w-0 flex-col gap-4 rounded-xl border border-line p-4">
          <legend className="max-w-full px-2 font-bold break-words">{person.name || `Pastor(a) ${index + 1}`}</legend>
          <MoveButtons label={`pessoa ${index + 1}`} index={index} count={section.people.length} onMove={(d) => onChange({ ...section, people: moveItem(section.people, index, d) })} onRemove={() => onChange({ ...section, people: section.people.filter((p) => p.id !== person.id) })} />
          <TextField label="Nome" value={person.name} maxLength={120} onChange={(name) => patch({ name })} />
          <TextField label="Função" list={rolesId} value={person.role} maxLength={120} onChange={(role) => patch({ role })} />
          <CheckField label="Destacar perfil" checked={person.pastor} onChange={(pastor) => patch({ pastor })} />
          <TextField label="Biografia" value={person.bio} maxLength={4000} multiline onChange={(bio) => patch({ bio })} />
          <PhotoField label="Foto do perfil" value={person.image} onChange={(image) => patch({ image })} />
        </fieldset>;
      })}
      <button type="button" disabled={section.people.length >= 30} onClick={() => onChange({ ...section, people: [...section.people, { id: crypto.randomUUID(), name: "", role: "", bio: "", image: "", pastor: false }] })} className="min-h-11 rounded-full border border-ink px-5 font-bold disabled:opacity-50">Adicionar pastor(a)</button>
    </>;
    default: return <>
      <TextField label={section.kind === "legal" ? "Dados institucionais (um por linha, no formato Nome: valor)" : "Texto"} value={section.text} multiline onChange={(text) => onChange({ ...section, text })} />
      {section.kind !== "legal" ? <>
        <PhotoField label="Fotografia complementar (opcional)" value={section.image} onChange={(image) => onChange({ ...section, image })} />
        <TextField label="Descrição acessível da fotografia" value={section.alt} maxLength={300} onChange={(alt) => onChange({ ...section, alt })} />
      </> : null}
    </>;
  }
}
