"use client";

import { toast } from "sonner";
import { MessageCircle } from "lucide-react";
import { reminderMessage } from "@/lib/dashboard";

/** Copia o lembrete pro grupo do ministério, com quem ainda não respondeu e o link do mês. */
export function CopyReminderButton({
  monthName,
  deadline,
  path,
  missingFirstNames,
}: {
  monthName: string;
  deadline: string;
  path: string;
  missingFirstNames: string[];
}) {
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          const text = reminderMessage({
            monthName,
            deadline,
            url: `${window.location.origin}${path}`,
            missingFirstNames,
          });
          await navigator.clipboard.writeText(text);
          toast.success("Lembrete copiado! É só colar no grupo do ministério.");
        } catch {
          toast.error("Não deu pra copiar. Tente de novo.");
        }
      }}
      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-extrabold text-on-accent"
    >
      <MessageCircle size={16} strokeWidth={2} aria-hidden="true" /> Copiar lembrete pro WhatsApp
    </button>
  );
}
