"use client";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { EXAMPLE_MEDIA } from "./preview-examples";

function MiniPhoto({ src = EXAMPLE_MEDIA.worship, circle = false }: { src?: string; circle?: boolean }) {
  return <span className={`relative block h-full min-h-10 overflow-hidden ${circle ? "rounded-full" : "rounded-lg"}`}><Image src={src} alt="" fill sizes="(min-width: 768px) 260px, 50vw" className="object-cover" /></span>;
}
// Fotografias locais e amostras da composição de cada modelo.
function Thumbnail({ model }: { model: string }) {
  const image = <MiniPhoto src={model === "family" || model === "split" ? EXAMPLE_MEDIA.community : EXAMPLE_MEDIA.worship} />;
  const lines = <span className="flex flex-col justify-center gap-2 p-2"><span className="h-2 w-4/5 rounded bg-ink" /><span className="h-1 w-full rounded bg-soft/40" /><span className="h-1 w-3/4 rounded bg-soft/40" /><span className="mt-1 h-3 w-1/2 rounded-full bg-accent" /></span>;
  return <span aria-hidden="true" className="relative flex h-28 flex-col gap-2 overflow-hidden rounded-xl border border-line bg-site-bg p-3">
    {model === "classic" ? <span className="grid h-full grid-cols-2 gap-3">{lines}<span className="relative h-full pb-3 pl-2"><span className="absolute -top-1 right-0 size-10 rounded-full bg-accent" />{image}<span className="absolute right-5 bottom-0 left-0 h-5 rounded-lg bg-ink" /></span></span>
      : model === "split" ? <span className="-m-3 grid h-28 grid-cols-2 bg-site-soft">{image}{lines}</span>
      : model === "editorial" ? <span className="grid h-full grid-cols-2 gap-x-5 gap-y-2"><MiniPhoto src={EXAMPLE_MEDIA.community} /><span className="flex flex-col justify-center gap-2"><span className="h-2 rounded bg-ink" /><span className="h-1 rounded bg-soft/40" /></span><span className="flex flex-col justify-center gap-2"><span className="h-2 rounded bg-ink" /><span className="h-1 rounded bg-soft/40" /></span><MiniPhoto /></span>
      : model === "photo" || model === "carousel" || model === "video" ? <span className="relative h-full">{image}<span className="absolute inset-0 rounded-lg bg-black/30" /><span className="absolute top-3 left-3 max-w-2/3 text-[11px] leading-tight font-black text-white uppercase">{model === "carousel" ? "Seu próximo encontro" : model === "video" ? "Uma história em movimento" : "Sua mensagem aqui"}<span className="mt-2 block h-2 w-12 rounded-full bg-accent" /></span>{model === "carousel" ? <span className="absolute inset-x-0 bottom-1 text-center text-sm text-white">● ○ ○</span> : model === "video" ? <span className="absolute top-3 right-3 text-2xl text-white">▷</span> : null}</span>
      : model === "family" ? <>{image}<span className="grid grid-cols-3 gap-2">{[1, 2, 3].map((n) => <span key={n} className="h-5 rounded bg-site-soft" />)}</span></>
      : model === "journey" ? <span className="grid h-full grid-cols-[1fr_2fr] gap-3"><span className="flex flex-col justify-center gap-2 border-l-2 border-accent pl-3">{[1, 2, 3].map((n) => <span key={n} className="flex items-center gap-2"><span className="size-2 rounded-full bg-accent" /><span className="h-2 w-3/4 rounded bg-site-soft-2" /></span>)}</span><MiniPhoto src={EXAMPLE_MEDIA.community} /></span>
      : model === "leadership" ? <span className="grid h-full grid-cols-3 gap-3">{[1, 2, 3].map((n) => <span key={n} className="flex flex-col gap-2"><span className="mx-auto size-12"><MiniPhoto src={n === 2 ? EXAMPLE_MEDIA.secondPortrait : EXAMPLE_MEDIA.portrait} circle /></span><span className="h-2 rounded bg-ink" /></span>)}</span>
      : <span className="grid h-full grid-cols-2 gap-4">{[1, 2, 3, 4].map((n) => <span key={n} className="flex flex-col gap-1.5"><span className="h-1.5 w-3/4 rounded bg-ink" /><span className="h-1 rounded bg-soft/40" /><span className="h-1 w-4/5 rounded bg-soft/40" /></span>)}</span>}
  </span>;
}
export function ModelPicker<T extends string>({ label, models, value, onChange, onExample }: { label: string; models: readonly { key: T; label: string; description: string }[]; value: T; onChange: (value: T) => void; onExample?: (value: T) => void }) {
  return <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="mb-4 text-lg font-extrabold">{label}</legend>{models.map((model) => <div key={model.key} className="flex flex-col rounded-2xl border-2 border-line bg-card has-[:checked]:border-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2"><label className="relative flex cursor-pointer flex-1 flex-col gap-3 p-4">
    <input type="radio" name={label} value={model.key} checked={value === model.key} onChange={() => onChange(model.key)} className="sr-only" />
    <Thumbnail model={model.key} /><span className="text-sm font-extrabold">{model.label}{value === model.key ? " ✓" : ""}</span><span className="text-sm text-soft">{model.description}</span>
  </label>{onExample ? <button type="button" aria-label={`Ver exemplo: ${model.label}`} onClick={() => onExample(model.key)} className="mx-4 mb-3 inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-line px-4 text-sm font-extrabold hover:border-ink">Ver exemplo<ArrowUpRight size={15} aria-hidden="true" /></button> : null}</div>)}</fieldset>;
}
