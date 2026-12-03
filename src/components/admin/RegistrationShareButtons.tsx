"use client";

import { toast } from "sonner";
import { Copy } from "lucide-react";
import { WhatsAppIcon, whatsappButtonClass } from "@/components/icons/WhatsAppIcon";

/**
 * Botões do topo da tela de inscritos pra divulgar o link (além do QR code): "Mandar no WhatsApp" abre o
 * WhatsApp com a mensagem pronta (a pessoa escolhe o grupo ou contato) e
 * "Copiar link" copia só o endereço, pra colar onde quiser.
 */
export function RegistrationShareButtons({
  path,
  title,
  when,
  location,
  limited,
}: {
  /** "/agenda/cafe-com-pastor/inscricao" */
  path: string;
  title: string;
  /** "Seg 30/11, 20h → 21h" */
  when: string;
  location: string | null;
  /** o evento tem limite de vagas */
  limited: boolean;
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
    <>
      <button
        type="button"
        onClick={() =>
          window.open(`https://wa.me/?text=${encodeURIComponent(message())}`, "_blank", "noopener,noreferrer")
        }
        className={whatsappButtonClass}
      >
        <WhatsAppIcon /> Mandar link no WhatsApp
      </button>
      <button
        type="button"
        onClick={copyLink}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-line bg-card px-5 text-sm font-extrabold hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <Copy size={16} aria-hidden="true" /> Copiar link
      </button>
    </>
  );
}
