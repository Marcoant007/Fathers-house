"use client";

import { toast } from "sonner";
import { Copy, Link2 } from "lucide-react";
import { WhatsAppIcon, whatsappButtonClass } from "@/components/icons/WhatsAppIcon";

/**
 * Link da inscrição pra divulgar (além do QR code): "Mandar no WhatsApp" abre o
 * WhatsApp com a mensagem pronta (a pessoa escolhe o grupo ou contato) e
 * "Copiar link" copia só o endereço, pra colar onde quiser.
 */
export function RegistrationShareCard({
  path,
  title,
  when,
  location,
  limited,
  open,
}: {
  /** "/agenda/cafe-com-pastor/inscricao" */
  path: string;
  title: string;
  /** "Seg 30/11, 20h → 21h" */
  when: string;
  location: string | null;
  /** o evento tem limite de vagas */
  limited: boolean;
  /** inscrições abertas agora */
  open: boolean;
}) {
  const url = () => `${window.location.origin}${path}`;
  const message = () =>
    [
      `Inscrições abertas: ${title}! 🙌`,
      `📅 ${when}`,
      location ? `📍 ${location}` : null,
      "",
      `${limited ? "As vagas são limitadas, garanta a sua" : "Faça sua inscrição"}:`,
      url(),
    ]
      .filter((line) => line !== null)
      .join("\n");

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url());
      toast.success("Link copiado! É só colar onde quiser.");
    } catch {
      toast.error("Não deu pra copiar. Selecione o link e copie na mão.");
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-card p-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent/15">
          <Link2 size={18} strokeWidth={2} aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="font-extrabold">Link da inscrição</p>
          <p className="text-sm break-all text-soft">{path}</p>
        </div>
      </div>
      {!open ? (
        <p className="text-sm text-soft">
          As inscrições não estão abertas agora: quem abrir o link vê o aviso de encerrado.
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() =>
            window.open(`https://wa.me/?text=${encodeURIComponent(message())}`, "_blank", "noopener,noreferrer")
          }
          className={whatsappButtonClass}
        >
          <WhatsAppIcon /> Mandar no WhatsApp
        </button>
        <button
          type="button"
          onClick={copyLink}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-line px-5 text-sm font-extrabold hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <Copy size={16} aria-hidden="true" /> Copiar link
        </button>
      </div>
    </div>
  );
}
