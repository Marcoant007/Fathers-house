import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "cn";
import { TONE, type Tone } from "@/components/admin/ui/tones";

type StatCardProps = {
  tone: Tone;
  icon: LucideIcon;
  /** O número grande. */
  value: React.ReactNode;
  /** "de 25", "/60"… aparece menor ao lado do número. */
  of?: React.ReactNode;
  label: string;
  /** Uma linha curta embaixo (prazo, "3 novas"…). */
  hint?: React.ReactNode;
  /** 0 a 1: desenha a barrinha de progresso. */
  progress?: number;
  /** Cartão que leva pra outra página/filtro (Link). */
  href?: string;
  /** Cartão que filtra a lista na própria tela (botão). */
  onClick?: () => void;
  /** Filtro ativo agora. */
  selected?: boolean;
  /** Texto do canto ("ver lista →"); some se não for clicável. */
  action?: string;
};

/**
 * Cartão de número do painel (modelo "menos texto, mais números"): tom
 * colorido, ícone, número grande e rótulo curto. Quando dá pra clicar, vira
 * filtro/atalho e mostra "ver lista →".
 */
export function StatCard({
  tone,
  icon: Icon,
  value,
  of,
  label,
  hint,
  progress,
  href,
  onClick,
  selected,
  action = "ver lista →",
}: StatCardProps) {
  const t = TONE[tone];
  const clickable = !!href || !!onClick;
  const className = cn(
    "flex min-w-0 flex-col gap-3 rounded-3xl border-2 p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
    t.bg,
    t.ink,
    selected ? "border-current" : "border-transparent",
    clickable && !selected && "hover:border-current/30"
  );
  const body = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-card">
          <Icon size={20} strokeWidth={2.25} aria-hidden="true" />
        </span>
        {clickable ? <span className="text-xs font-extrabold opacity-85">{selected ? "mostrando ✓" : action}</span> : null}
      </span>
      <span className="flex flex-col gap-0.5">
        <span
          className={cn(
            "leading-none font-black break-words",
            // Palavra no lugar do número ("Publicada"): menor, pra caber no celular.
            typeof value === "string" && value.length > 4 ? "text-2xl lg:text-[28px]" : "text-[32px]"
          )}
        >
          {value}
          {of !== undefined ? <span className="text-xl"> {of}</span> : null}
        </span>
        <span className="text-sm font-bold">{label}</span>
      </span>
      {progress !== undefined ? (
        <span className="h-2 overflow-hidden rounded-full bg-card" aria-hidden="true">
          <span
            className={cn("block h-2 rounded-full", t.bar)}
            style={{ width: `${Math.round(Math.min(Math.max(progress, 0), 1) * 100)}%` }}
          />
        </span>
      ) : null}
      {hint ? <span className="text-[13px] font-bold">{hint}</span> : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} aria-current={selected ? "true" : undefined} className={className}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-pressed={selected} className={className}>
        {body}
      </button>
    );
  }
  return <div className={className}>{body}</div>;
}

/** Faixa de 2 a 4 cartões (empilha no celular). */
/** Faixa de cartões: 2 por linha no celular; 3 ou 4 no computador. */
export function StatStrip({ children, cols = 4 }: { children: React.ReactNode; cols?: 3 | 4 }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3", cols === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4")}>{children}</div>
  );
}
