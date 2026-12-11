"use client";
import { useCallback, useEffect, useState } from "react";
import type { HomeAppearance } from "@/lib/schemas/page-appearance";
import { ResponsivePhoto } from "./ResponsivePhoto";
import { contentPosition, HeroContent } from "./HeroContent";
import { useStillMedia } from "./useMotionPreference";

export function BannerCarousel({ config }: { config: HomeAppearance["carousel"] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const still = useStillMedia();
  const slides = config.slides;
  const index = slides.length ? current % slides.length : 0;
  const rotating = config.autoplay && !paused && !still && !interacting && slides.length > 1;
  const revealSlide = useCallback((node: HTMLDivElement | null) => {
    if (node && !still) node.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 350, easing: "ease-out" });
  }, [still]);
  useEffect(() => {
    if (!rotating) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setCurrent((value) => (value + 1) % slides.length);
    }, config.interval * 1000);
    return () => window.clearInterval(timer);
  }, [rotating, config.interval, slides.length]);
  if (!slides.length) return <section className="container-site py-20"><p>Adicione banners para visualizar o carrossel.</p></section>;
  const slide = slides[index];
  const navigate = (direction: number) => { setPaused(true); setCurrent((index + direction + slides.length) % slides.length); };
  return (
    <section aria-label="Banners em destaque" aria-roledescription="carrossel" tabIndex={0}
      onMouseEnter={() => setInteracting(true)} onMouseLeave={() => setInteracting(false)}
      onFocusCapture={(event) => { if (!(event.target as HTMLElement).closest("[data-carousel-playback]")) setPaused(true); }}
      onKeyDown={(event) => { if (event.target !== event.currentTarget) return; if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); navigate(event.key === "ArrowLeft" ? -1 : 1); } }}
      className="relative isolate overflow-hidden bg-band focus-visible:outline-accent [&_button]:focus-visible:outline-white">
      <div key={slide.id} ref={revealSlide} role="group" aria-roledescription="slide" aria-label={`${index + 1} de ${slides.length}`} className="relative min-h-[480px] md:min-h-[650px]">
        <ResponsivePhoto src={slide.image} mobile={slide.mobileImage} alt={slide.alt} priority />
        <div className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: slide.darken / 100 }} />
        <div className={`container-site relative flex min-h-[480px] flex-col justify-center px-16 py-24 md:min-h-[650px] ${contentPosition[slide.position]}`}><HeroContent content={slide} overlay /></div>
      </div>
      <div className="absolute inset-x-5 bottom-4 flex flex-wrap items-center justify-center gap-3">
        {config.indicators && slides.length > 1 ? slides.map((item, i) => <button type="button" key={item.id} aria-label={`Ir para banner ${i + 1}`} aria-current={i === index ? "true" : undefined} onClick={() => { setPaused(true); setCurrent(i); }} className="flex size-11 items-center justify-center rounded-full bg-black text-white"><span className={`size-3 rounded-full ${i === index ? "bg-accent" : "bg-white"}`} /></button>) : null}
        {config.autoplay && slides.length > 1 && !still ? <button type="button" data-carousel-playback onClick={() => setPaused(!paused)} className="min-h-11 rounded-full bg-black px-5 text-sm font-bold text-white">{paused ? "Reproduzir banners" : "Pausar banners"}</button> : null}
      </div>
      {config.arrows && slides.length > 1 ? <>
        <button type="button" aria-label="Banner anterior" onClick={() => navigate(-1)} className="absolute top-1/2 left-2 size-11 -translate-y-1/2 rounded-full bg-black text-2xl text-white">‹</button>
        <button type="button" aria-label="Próximo banner" onClick={() => navigate(1)} className="absolute top-1/2 right-2 size-11 -translate-y-1/2 rounded-full bg-black text-2xl text-white">›</button>
      </> : null}
      <p className="sr-only" aria-live={rotating ? "off" : "polite"}>Banner {index + 1} de {slides.length}{slide.title ? `: ${slide.title}` : ""}</p>
    </section>
  );
}
