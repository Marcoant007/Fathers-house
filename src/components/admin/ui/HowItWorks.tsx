import { ChevronDown, CircleHelp } from "lucide-react";

/**
 * As explicações da tela ficam guardadas aqui, fechadas: quem já sabe não
 * precisa ler de novo; quem tem dúvida clica em "Como funciona?".
 */
export function HowItWorks({ children, title = "Como funciona?" }: { children: React.ReactNode; title?: string }) {
  return (
    <details className="group self-start rounded-2xl text-[15px] open:w-full open:bg-card open:p-5">
      <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-full border-2 border-dashed border-line px-4 text-sm font-extrabold text-soft hover:border-ink hover:text-ink group-open:border-transparent group-open:px-0 group-open:text-ink [&::-webkit-details-marker]:hidden">
        <CircleHelp size={16} strokeWidth={2.25} aria-hidden="true" />
        {title}
        <ChevronDown size={16} strokeWidth={2.25} aria-hidden="true" className="transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-3 flex flex-col gap-2 leading-[1.6] text-soft">{children}</div>
    </details>
  );
}
