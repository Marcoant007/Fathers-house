import type { CSSProperties } from "react";
import { accentVars, sitePalette, type ColorStyle } from "@/lib/theme";
import { Logo } from "@/components/site/Logo";

/** Mini home com a cor e o estilo em edição, sem tocar no tema real da página. */
export function ThemePreview({ color, colorStyle }: { color: string; colorStyle: ColorStyle }) {
  const vars = { ...accentVars(color), ...sitePalette(color, colorStyle) } as CSSProperties;

  return (
    <div style={vars} className="overflow-hidden rounded-3xl border border-line bg-site-bg text-ink">
      <header className="flex items-center justify-between border-b border-line px-5 py-3">
        <Logo iconClassName="h-6" textClassName="text-[9px]" />
        <span className="h-2 w-16 rounded-full bg-sand-2" aria-hidden="true" />
      </header>

      <div className="flex flex-col gap-3 px-5 py-6">
        <span className="eyebrow text-[9px] tracking-[2px]">Bem-vindo à nossa casa</span>
        <p className="text-lg leading-tight font-black uppercase">Uma casa firme, de portas abertas.</p>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-accent px-4 py-1.5 text-[11px] font-extrabold text-on-accent">
            Planeje sua visita
          </span>
          <span className="rounded-full border-2 border-ink px-4 py-1.5 text-[11px] font-extrabold">Ver agenda</span>
        </div>
      </div>

      <div className="mx-5 flex divide-x divide-band-line rounded-2xl bg-band text-paper">
        <span className="flex-1 px-3 py-3 text-center text-[11px] font-bold">Domingo · 18h</span>
        <span className="flex-1 px-3 py-3 text-center text-[11px] font-bold">Terça · 20h</span>
      </div>

      <div className="flex gap-3 px-5 py-5">
        <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-card">
          <span className="flex h-14 items-center justify-center bg-site-photo text-[10px] font-bold text-soft">
            Foto do evento
          </span>
          <span className="flex flex-col gap-1 p-3">
            <span className="label-caps text-[9px] tracking-[2px] text-label">Família</span>
            <span className="text-[12px] font-extrabold">Noite de louvor</span>
          </span>
        </div>
        <div className="flex flex-1 flex-col justify-between gap-2 rounded-2xl bg-site-soft p-3">
          <span className="text-[12px] font-extrabold">Quem somos</span>
          <span className="self-start rounded-full bg-tag px-3 py-1 text-[10px] font-extrabold text-tag-ink">Kids</span>
        </div>
      </div>

      <div className="mx-5 mb-5 flex items-center justify-between gap-3 rounded-2xl bg-accent px-5 py-4 text-on-accent">
        <span className="text-[13px] font-black uppercase">Contribua com a obra</span>
        <span className="rounded-full bg-ink px-3 py-1.5 text-[11px] font-extrabold text-paper">Copiar chave</span>
      </div>
    </div>
  );
}
