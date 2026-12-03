"use client";

import { Check } from "lucide-react";
import { COLOR_STYLES, sitePalette, type ColorStyle } from "@/lib/theme";

/**
 * Escolha do estilo de cores do site. As amostrinhas são calculadas com a cor
 * de destaque que está sendo editada, então mudam junto com ela.
 */
export function ColorStylePicker({
  color,
  value,
  onChange,
}: {
  color: string;
  value: ColorStyle;
  onChange: (style: ColorStyle) => void;
}) {
  return (
    <fieldset className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <legend className="sr-only">Estilo de cores</legend>
      {COLOR_STYLES.map((style) => {
        const p = sitePalette(color, style.key);
        // A cor "oposta" do estilo Destaque aparece como amostra a mais.
        const pop = p["--eyebrow-bar"].startsWith("#") ? [p["--eyebrow-bar"]] : [];
        const swatches = [p["--site-soft"], p["--site-photo"], p["--band"], color, ...pop];
        const selected = value === style.key;
        return (
          <label
            key={style.key}
            className="relative flex cursor-pointer flex-col gap-3 rounded-2xl border-2 border-line bg-card p-4 hover:border-soft has-[:checked]:border-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink"
          >
            <input
              type="radio"
              name="colorStyle"
              value={style.key}
              checked={selected}
              onChange={() => onChange(style.key)}
              className="sr-only"
            />
            <span className="flex items-center gap-1.5" aria-hidden="true">
              {swatches.map((hex, i) => (
                <span key={i} className="h-8 flex-1 rounded-lg border border-black/10" style={{ background: hex }} />
              ))}
            </span>
            <span className="flex items-center justify-between gap-2">
              <span className="text-[15px] font-extrabold">{style.label}</span>
              {selected ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-0.5 text-xs font-extrabold text-paper">
                  <Check size={12} strokeWidth={3} aria-hidden="true" /> escolhido
                </span>
              ) : null}
            </span>
            <span className="text-sm leading-normal text-soft">{style.description}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
