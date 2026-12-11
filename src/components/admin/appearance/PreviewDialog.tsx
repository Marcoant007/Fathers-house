"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** O top layer do dialog evita que transformações do painel limitem a ampliação. */
export function PreviewDialog({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>("[data-preview-close]")?.focus();
    return () => {
      dialog.close();
      document.documentElement.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, []);
  return createPortal(<dialog ref={ref} aria-label={label} onCancel={(event) => { event.preventDefault(); onClose(); }} className="fixed inset-0 m-auto h-[calc(100dvh-24px)] max-h-none w-[calc(100vw-24px)] max-w-none flex-col gap-3 overflow-hidden rounded-3xl border-2 border-ink bg-paper p-3 text-ink shadow-2xl backdrop:bg-black/50 open:flex md:p-5">
    {children}
  </dialog>, document.body);
}
