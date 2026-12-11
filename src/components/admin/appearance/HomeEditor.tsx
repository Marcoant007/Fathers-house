"use client";
import type { HomeAppearance, HeroPhoto } from "@/lib/schemas/page-appearance";
import { emptyPhoto, HOME_MODELS, moveItem } from "@/lib/page-appearance";
import { ModelPicker } from "./ModelPicker";
import { CheckField, ContentFields, MoveButtons, OverlayFields, PhotoField, TextField, VideoField } from "./EditorFields";

function PhotoEditor({ value, onChange }: { value: HeroPhoto; onChange: (patch: Partial<HeroPhoto>) => void }) {
  return <>
    <PhotoField label="Imagem desktop" value={value.image} onChange={(image) => onChange({ image })} />
    <PhotoField label="Imagem mobile (opcional)" value={value.mobileImage} onChange={(mobileImage) => onChange({ mobileImage })} />
    <TextField label="Descrição acessível da imagem" value={value.alt} maxLength={300} onChange={(alt) => onChange({ alt })} />
    <ContentFields value={value} onChange={onChange} />
    <OverlayFields {...value} onChange={onChange} />
  </>;
}
export function HomeEditor({ value, onChange, classicFields, onExample }: { value: HomeAppearance; onChange: (value: HomeAppearance) => void; classicFields: React.ReactNode; onExample?: (model: HomeAppearance["model"]) => void }) {
  return <div className="flex flex-col gap-6">
    <ModelPicker label="Modelo da página inicial" models={HOME_MODELS} value={value.model} onChange={(model) => onChange({ ...value, model })} onExample={onExample} />
    <p className="text-sm text-soft">Trocar de modelo preserva o conteúdo dos demais modelos. Imagens: JPEG, PNG ou WebP, até 5 MB.</p>
    {value.model === "classic" ? classicFields : null}
    {value.model === "photo" ? <PhotoEditor value={value.photo} onChange={(patch) => onChange({ ...value, photo: { ...value.photo, ...patch } })} /> : null}
    {value.model === "split" ? <>
      <PhotoField label="Fotografia" value={value.split.image} onChange={(image) => onChange({ ...value, split: { ...value.split, image } })} />
      <TextField label="Descrição acessível da imagem" value={value.split.alt} maxLength={300} onChange={(alt) => onChange({ ...value, split: { ...value.split, alt } })} />
      <CheckField label="Imagem à esquerda" checked={value.split.imageSide === "left"} onChange={(left) => onChange({ ...value, split: { ...value.split, imageSide: left ? "left" : "right" } })} />
      <ContentFields value={value.split} onChange={(patch) => onChange({ ...value, split: { ...value.split, ...patch } })} />
    </> : null}
    {value.model === "video" ? <>
      <VideoField label="Vídeo de fundo" value={value.video.src} onChange={(src) => onChange({ ...value, video: { ...value.video, src } })} />
      <PhotoField label="Imagem de fallback (obrigatória)" value={value.video.poster} onChange={(poster) => onChange({ ...value, video: { ...value.video, poster } })} />
      <TextField label="Descrição acessível da imagem" value={value.video.alt} maxLength={300} onChange={(alt) => onChange({ ...value, video: { ...value.video, alt } })} />
      <p className="text-sm text-soft">O vídeo toca sem áudio e em loop no desktop. Celulares e visitantes com movimento reduzido veem a imagem alternativa.</p>
      <ContentFields value={value.video} onChange={(patch) => onChange({ ...value, video: { ...value.video, ...patch } })} />
      <OverlayFields {...value.video} onChange={(patch) => onChange({ ...value, video: { ...value.video, ...patch } })} />
    </> : null}
    {value.model === "carousel" ? <CarouselEditor value={value.carousel} onChange={(carousel) => onChange({ ...value, carousel })} /> : null}
  </div>;
}
function CarouselEditor({ value, onChange }: { value: HomeAppearance["carousel"]; onChange: (value: HomeAppearance["carousel"]) => void }) {
  return <div className="flex flex-col gap-5">
    <CheckField label="Reprodução automática" checked={value.autoplay} onChange={(autoplay) => onChange({ ...value, autoplay })} />
    <label className="flex flex-col gap-2 text-sm font-bold">Intervalo entre banners (3 a 30 segundos)<input type="number" min={3} max={30} value={value.interval} onChange={(e) => onChange({ ...value, interval: Number(e.target.value) })} className="min-h-11 rounded-xl border border-line px-3" /></label>
    <CheckField label="Mostrar setas de navegação" checked={value.arrows} onChange={(arrows) => onChange({ ...value, arrows })} />
    <CheckField label="Mostrar indicadores" checked={value.indicators} onChange={(indicators) => onChange({ ...value, indicators })} />
    {value.slides.map((slide, index) => <details key={slide.id} className="rounded-2xl border border-line bg-card p-5" open>
      <summary className="cursor-pointer py-2 font-extrabold">Banner {index + 1}{slide.title ? ` — ${slide.title}` : ""}</summary>
      <div className="mt-4 flex flex-col gap-5">
        <MoveButtons label={`banner ${index + 1}`} index={index} count={value.slides.length} onMove={(d) => onChange({ ...value, slides: moveItem(value.slides, index, d) })} onRemove={() => onChange({ ...value, slides: value.slides.filter((s) => s.id !== slide.id) })} />
        <PhotoEditor value={slide} onChange={(patch) => onChange({ ...value, slides: value.slides.map((s) => s.id === slide.id ? { ...s, ...patch } : s) })} />
      </div>
    </details>)}
    <button type="button" disabled={value.slides.length >= 12} onClick={() => onChange({ ...value, slides: [...value.slides, { ...emptyPhoto(), id: crypto.randomUUID() }] })} className="min-h-11 rounded-full border-2 border-ink px-5 font-bold disabled:opacity-50">Adicionar banner ({value.slides.length}/12)</button>
  </div>;
}
