"use client";
import { useId, useState } from "react";
import { upload } from "@vercel/blob/client";
import { ImageDrop } from "@/components/admin/ImageDrop";
import { fieldInputClass } from "@/components/admin/FormField";
import { videoUploadError } from "@/lib/appearance-upload";
import type { HomeAppearance } from "@/lib/schemas/page-appearance";

export function TextField({ label, value, onChange, multiline = false, maxLength = 10000, list }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean; maxLength?: number; list?: string }) {
  const id = useId();
  const props = { id, value, maxLength, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value), className: multiline ? fieldInputClass(false).replace("h-12", "min-h-32 py-3") : fieldInputClass(false) };
  return <div className="flex flex-col gap-2"><label htmlFor={id} className="text-sm font-extrabold">{label}</label>{multiline ? <textarea {...props} rows={4} /> : <input {...props} list={list} />}</div>;
}
export function CheckField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <label className="flex min-h-11 items-center gap-3 text-sm font-bold"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-5" />{label}</label>;
}
export function PhotoField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const id = useId();
  return <div role="group" aria-labelledby={id} className="flex flex-col gap-2"><p id={id} className="text-sm font-extrabold">{label}</p><ImageDrop value={value || null} onChange={(src) => onChange(src || "")} pathPrefix="aparencia" /></div>;
}
export function VideoField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  async function send(file: File) {
    const invalid = videoUploadError(file.type, file.size);
    setError(invalid);
    if (invalid) return;
    setProgress(0);
    try {
      const extension = file.type === "video/webm" ? "webm" : "mp4";
      const blob = await upload(`appearance-videos/${crypto.randomUUID()}.${extension}`, file, {
        access: "public", handleUploadUrl: "/api/blob/appearance-video", onUploadProgress: (p) => setProgress(p.percentage),
      });
      onChange(blob.url);
    } catch { setError("Não foi possível enviar o vídeo. Tente novamente."); }
    finally { setProgress(null); }
  }
  return <div className="flex flex-col gap-2">
    <label className="flex flex-col gap-2 text-sm font-bold">{label}<input type="file" accept="video/mp4,video/webm" disabled={progress !== null} onChange={(e) => { const file = e.target.files?.[0]; if (file) void send(file); e.target.value = ""; }} className="min-h-11 rounded-xl border border-line p-3" /></label>
    <p className="text-sm text-soft">MP4 ou WebM, até 20 MB. Prefira vídeos curtos e comprimidos.</p>
    {progress !== null ? <p role="status">Enviando: {Math.round(progress)}%</p> : null}
    {value ? <div className="flex flex-col gap-2"><video src={value} controls preload="none" className="max-h-40 rounded-xl" /><button type="button" onClick={() => onChange("")} className="self-start text-sm font-bold underline">Remover vídeo</button></div> : null}
    {error ? <p role="alert" className="text-sm font-bold text-danger">{error}</p> : null}
  </div>;
}
type Content = Pick<HomeAppearance["photo"], "title" | "description" | "buttons">;
export function ContentFields({ value, onChange }: { value: Content; onChange: (patch: Partial<Content>) => void }) {
  return <>
    <TextField label="Título (opcional)" value={value.title} maxLength={200} onChange={(title) => onChange({ title })} />
    <TextField label="Descrição (opcional)" value={value.description} maxLength={2000} multiline onChange={(description) => onChange({ description })} />
    {[0, 1].map((index) => <div key={index} className="grid gap-3 sm:grid-cols-2">
      <TextField label={`Botão ${index + 1}: texto (opcional)`} value={value.buttons[index]?.label || ""} maxLength={80} onChange={(label) => {
        const buttons = [...value.buttons]; while (buttons.length <= index) buttons.push({ label: "", href: "" }); buttons[index] = { ...buttons[index], label }; onChange({ buttons });
      }} />
      <TextField label={`Botão ${index + 1}: destino`} value={value.buttons[index]?.href || ""} maxLength={2048} onChange={(href) => {
        const buttons = [...value.buttons]; while (buttons.length <= index) buttons.push({ label: "", href: "" }); buttons[index] = { ...buttons[index], href }; onChange({ buttons });
      }} />
    </div>)}
  </>;
}
export function OverlayFields({ darken, position, onChange }: { darken: number; position: HomeAppearance["photo"]["position"]; onChange: (patch: { darken?: number; position?: HomeAppearance["photo"]["position"] }) => void }) {
  return <>
    <label className="flex flex-col gap-2 text-sm font-bold">Escurecimento: {darken}%<input type="range" min={0} max={90} value={darken} onChange={(e) => onChange({ darken: Number(e.target.value) })} /></label>
    <label className="flex flex-col gap-2 text-sm font-bold">Posição do conteúdo<select value={position} onChange={(e) => onChange({ position: e.target.value as typeof position })} className={fieldInputClass(false)}><option value="left">À esquerda</option><option value="center">Centralizado</option><option value="right">À direita</option></select></label>
    <p className="text-sm text-soft">Deixe títulos, descrição e botões vazios para exibir somente a arte. Textos sobrepostos têm um fundo de proteção para manter a leitura.</p>
  </>;
}
export function MoveButtons({ index, count, label, onMove, onRemove }: { index: number; count: number; label: string; onMove: (direction: -1 | 1) => void; onRemove: () => void }) {
  return <div className="flex flex-wrap gap-2">
    <button type="button" disabled={index === 0} aria-label={`Subir ${label}`} onClick={() => onMove(-1)} className="min-h-11 rounded-full border border-line px-4 text-sm font-bold disabled:opacity-40">↑ Subir</button>
    <button type="button" disabled={index === count - 1} aria-label={`Descer ${label}`} onClick={() => onMove(1)} className="min-h-11 rounded-full border border-line px-4 text-sm font-bold disabled:opacity-40">↓ Descer</button>
    <button type="button" aria-label={`Remover ${label}`} onClick={onRemove} className="min-h-11 rounded-full border border-line px-4 text-sm font-bold text-danger">Remover</button>
  </div>;
}
