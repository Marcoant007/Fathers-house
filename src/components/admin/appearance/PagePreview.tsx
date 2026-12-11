"use client";
import { useState } from "react";
import type { ColorStyle } from "@/lib/theme";
import type { AboutAppearance, HomeAppearance } from "@/lib/schemas/page-appearance";
import { HomePresentation, type ClassicHeroProps } from "@/components/site/appearance/HomePresentation";
import { AboutPresentation } from "@/components/site/appearance/AboutPresentation";
import { AboutBlock } from "@/components/site/AboutBlock";
import { ABOUT_MODELS, HOME_MODELS } from "@/lib/page-appearance";
import { aboutExample, aboutHasPreviewContent, EXAMPLE_MEDIA, homeExample, homeHasPreviewContent, type ExampleRequest } from "./preview-examples";
import { PreviewDialog } from "./PreviewDialog";
import { PreviewViewport } from "./PreviewViewport";

export function PagePreview({ page, home, about, classic, homeAboutImage, color, colorStyle, exampleRequest }: { page: "home" | "about"; home: HomeAppearance; about: AboutAppearance; classic: ClassicHeroProps; homeAboutImage: string; color: string; colorStyle: ColorStyle; exampleRequest?: ExampleRequest }) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [expanded, setExpanded] = useState(false);
  const model = page === "home" ? home.model : about.model;
  const previewKey = `${page}:${model}:${exampleRequest?.id ?? 0}`;
  const [choice, setChoice] = useState<{ key: string; example: boolean } | null>(null);
  const requested = exampleRequest?.page === page;
  const hasContent = page === "home" ? homeHasPreviewContent(home) : aboutHasPreviewContent(about);
  const isExample = choice?.key === previewKey ? choice.example : requested || !hasContent;
  const displayedHome = isExample ? homeExample(exampleRequest?.page === "home" && page === "home" ? exampleRequest.model : home.model) : home;
  const displayedAbout = isExample ? aboutExample(exampleRequest?.page === "about" && page === "about" ? exampleRequest.model : about.model) : about;
  const exampleLabel = page === "home" ? HOME_MODELS.find((item) => item.key === displayedHome.model)?.label : ABOUT_MODELS.find((item) => item.key === displayedAbout.model)?.label;
  const heading = `Prévia · ${page === "home" ? "Página inicial" : "Quem somos"}`;
  const frameTitle = `Prévia ${device === "desktop" ? "desktop" : "mobile"} da página ${page === "home" ? "inicial" : "Quem somos"}`;
  const toolbar = (modal: boolean) => <div className="flex shrink-0 flex-wrap items-center gap-2">
    <span className="mr-auto text-sm font-extrabold">{heading}</span>
    {(["desktop", "mobile"] as const).map((mode) => <button type="button" key={mode} aria-pressed={device === mode} onClick={() => setDevice(mode)} className={`min-h-11 rounded-full border border-line px-4 text-sm font-bold ${device === mode ? "bg-ink text-paper" : "bg-card"}`}>{mode === "desktop" ? "Desktop" : "Mobile"}</button>)}
    <button type="button" data-preview-close={modal ? "" : undefined} aria-expanded={modal} onClick={() => setExpanded(!modal)} className="min-h-11 px-3 text-sm font-bold underline">{modal ? "Fechar ampliação" : "Ampliar"}</button>
  </div>;
  const modeSwitcher = <div role="group" aria-label="Conteúdo da prévia" className="flex shrink-0 flex-wrap gap-2">
    {[{ example: true, label: "Ver exemplo" }, { example: false, label: "Seu conteúdo" }].map((option) => <button key={option.label} type="button" aria-pressed={isExample === option.example} onClick={() => setChoice({ key: previewKey, example: option.example })} className={`min-h-11 rounded-full border px-4 text-sm font-bold ${isExample === option.example ? "border-ink bg-ink text-paper" : "border-line bg-card"}`}>{option.label}</button>)}
  </div>;
  const status = isExample ? <p role="status" className="shrink-0 rounded-2xl border border-line bg-site-soft p-3 text-sm leading-relaxed"><strong>Exemplo ilustrativo · {exampleLabel}.</strong> Fotos e textos mostram como este modelo pode ficar. Eles não preenchem os campos nem são publicados ao aplicar suas alterações.</p> : !hasContent ? <p className="shrink-0 rounded-2xl bg-sand p-3 text-sm">Este modelo ainda não tem conteúdo cadastrado. Use “Ver exemplo” para conhecer a composição com fotos e textos.</p> : null;
  const content = <>
    {isExample ? <div className="border-b border-line bg-site-soft px-5 py-3 text-center text-sm font-bold">Exemplo ilustrativo · substitua fotos e textos pelos conteúdos da igreja</div> : null}
    {page === "home" ? <>
      <HomePresentation key={`${previewKey}:${isExample}`} config={displayedHome} classic={isExample ? { imageSrc: EXAMPLE_MEDIA.worship, nextServiceLabel: null, address: null } : classic} />
      <section className="pt-12 md:pt-28"><AboutBlock title={isExample ? "Um espaço para apresentar sua comunidade." : "Uma família construída sobre a Rocha."} text={isExample ? "Neste bloco, uma fotografia e um breve texto convidam o visitante a conhecer a igreja." : "Somos uma igreja que acredita no poder da comunidade: um lugar para pertencer, crescer na fé e servir."} imageSrc={isExample ? EXAMPLE_MEDIA.community : homeAboutImage} /></section>
    </> : <AboutPresentation key={`${previewKey}:${isExample}`} config={displayedAbout} />}
  </>;
  const footer = <p className="shrink-0 text-xs text-soft">Prévia sem publicação. Role dentro da imagem para conferir o conteúdo.</p>;
  return <>
    <div className="sticky top-6 flex flex-col gap-3">
      {toolbar(false)}{modeSwitcher}{status}
      {expanded ? <div aria-hidden="true" className="h-64 rounded-2xl bg-site-soft" /> : <PreviewViewport device={device} title={frameTitle} color={color} colorStyle={colorStyle}>{content}</PreviewViewport>}
      {footer}
    </div>
    {expanded ? <PreviewDialog label={heading} onClose={() => setExpanded(false)}>
      {toolbar(true)}{modeSwitcher}{status}
      <PreviewViewport expanded device={device} title={frameTitle} color={color} colorStyle={colorStyle} onEscape={() => setExpanded(false)}>{content}</PreviewViewport>
      {footer}
    </PreviewDialog> : null}
  </>;
}
