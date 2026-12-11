import { Hero } from "@/components/site/Hero";
import type { HomeAppearance } from "@/lib/schemas/page-appearance";
import { BannerCarousel } from "./BannerCarousel";
import { BackgroundVideo } from "./BackgroundVideo";
import { ResponsivePhoto } from "./ResponsivePhoto";
import { contentPosition, HeroContent } from "./HeroContent";

export type ClassicHeroProps = { nextServiceLabel: string | null; address: string | null; imageSrc: string };
export function HomePresentation({ config, classic }: { config: HomeAppearance; classic: ClassicHeroProps }) {
  if (config.model === "classic") return <Hero {...classic} />;
  if (config.model === "carousel") return <BannerCarousel config={config.carousel} />;
  if (config.model === "split") return (
    <section className="bg-site-soft">
      <div className="mx-auto grid max-w-[1600px] md:min-h-[650px] md:grid-cols-2">
        <div className={`relative min-h-[320px] md:min-h-[650px] ${config.split.imageSide === "right" ? "md:order-2" : ""}`}><ResponsivePhoto src={config.split.image} alt={config.split.alt} priority /></div>
        <div className="flex items-center px-6 py-14 md:px-14 md:py-24"><HeroContent content={config.split} /></div>
      </div>
    </section>
  );
  const content = config.model === "video" ? config.video : config.photo;
  return (
    <section className="relative isolate overflow-hidden bg-band">
      {config.model === "video" ? <>
        <ResponsivePhoto src={config.video.poster} alt={config.video.alt} priority />
        <BackgroundVideo key={config.video.src} src={config.video.src} poster={config.video.poster} />
      </> : <ResponsivePhoto src={config.photo.image} mobile={config.photo.mobileImage} alt={config.photo.alt} priority />}
      <div className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: content.darken / 100 }} />
      <div className={`container-site pointer-events-none relative flex min-h-[480px] flex-col justify-center py-16 md:min-h-[700px] ${contentPosition[content.position]}`}>
        <div className="pointer-events-auto"><HeroContent content={content} overlay /></div>
      </div>
    </section>
  );
}
