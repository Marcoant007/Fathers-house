"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { accentVars, sitePalette, type ColorStyle } from "@/lib/theme";
import { MotionViewport } from "@/components/site/appearance/useMotionPreference";

export function PreviewViewport({ expanded = false, device, title, color, colorStyle, children, onEscape }: { expanded?: boolean; device: "desktop" | "mobile"; title: string; color: string; colorStyle: ColorStyle; children: ReactNode; onEscape?: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState({ width: 360, height: 600 });
  const [previewDocument, setPreviewDocument] = useState<Document | null>(null);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setBounds({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const targetDocument = frame.current?.contentDocument;
    if (!previewDocument || !targetDocument) return;
    const copyStyles = () => {
      targetDocument.head.querySelectorAll("[data-preview-style]").forEach((node) => node.remove());
      document.head.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => {
        const clone = node.cloneNode(true) as HTMLElement;
        clone.setAttribute("data-preview-style", "");
        targetDocument.head.appendChild(clone);
      });
      targetDocument.body.style.fontFamily = getComputedStyle(document.body).fontFamily;
      targetDocument.documentElement.style.setProperty("--font-montserrat", getComputedStyle(document.documentElement).getPropertyValue("--font-montserrat"));
    };
    copyStyles();
    const observer = new MutationObserver(copyStyles);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [previewDocument]);
  useEffect(() => {
    const targetDocument = frame.current?.contentDocument;
    if (!previewDocument || !targetDocument || !onEscape) return;
    // Eventos de teclado do iframe não chegam ao dialog da página principal.
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onEscape(); }
    };
    targetDocument.addEventListener("keydown", closeOnEscape, true);
    return () => targetDocument.removeEventListener("keydown", closeOnEscape, true);
  }, [previewDocument, onEscape]);
  useEffect(() => {
    const targetDocument = frame.current?.contentDocument;
    if (!previewDocument || !targetDocument) return;
    // Somente vídeos de fundo mudos são iniciados pela página do painel.
    const startBackgrounds = () => {
      targetDocument.querySelectorAll<HTMLVideoElement>("video[autoplay]").forEach((video) => {
        if (video.muted && video.paused) void video.play().catch(() => {});
      });
    };
    startBackgrounds();
    const observer = new MutationObserver(startBackgrounds);
    observer.observe(targetDocument.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [previewDocument]);

  // Ampliado: desktop ocupa toda a largura real. Mobile mantém 390px e fica centralizado.
  const availableWidth = Math.max(1, bounds.width);
  const width = device === "mobile" ? 390 : expanded ? availableWidth : 1280;
  const scale = Math.min(1, availableWidth / width);
  const height = expanded ? Math.max(1, bounds.height / scale) : 850;
  return <div ref={container} data-preview-viewport className={`flex w-full justify-center overflow-hidden rounded-2xl border border-line bg-site-soft ${expanded ? "min-h-0 flex-1" : "shrink-0"}`} style={expanded ? undefined : { height: 850 * scale }}>
    <div className="relative shrink-0 overflow-hidden bg-site-bg" style={{ width: width * scale, height: height * scale }}>
      <iframe ref={frame} title={title} srcDoc={'<!doctype html><html lang="pt-BR"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0"><div id="preview"></div></body></html>'} sandbox="allow-same-origin" allow="autoplay" onLoad={() => setPreviewDocument(frame.current?.contentDocument || null)} style={{ position: "absolute", top: 0, left: 0, width, height, transform: `scale(${scale})`, transformOrigin: "top left", border: 0 }} />
    </div>
    {previewDocument?.getElementById("preview") ? createPortal(<MotionViewport value={previewDocument.defaultView}><div style={{ ...accentVars(color), ...sitePalette(color, colorStyle) } as CSSProperties} className="min-h-screen overflow-x-hidden bg-site-bg text-ink" onClickCapture={(event) => { if ((event.target as Element).closest("a")) event.preventDefault(); }}>
      {children}
    </div></MotionViewport>, previewDocument.getElementById("preview")!) : null}
  </div>;
}
