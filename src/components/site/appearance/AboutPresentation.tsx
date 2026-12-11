import { Eyebrow } from "@/components/site/Eyebrow";
import type { AboutAppearance } from "@/lib/schemas/page-appearance";
import { ResponsivePhoto } from "./ResponsivePhoto";
import { AboutSections } from "./AboutSections";

export function AboutPresentation({ config }: { config: AboutAppearance }) {
  const header = <div className="flex flex-col gap-4">
    {config.eyebrow ? <Eyebrow>{config.eyebrow}</Eyebrow> : null}
    {config.title ? <h1 className="h-section max-w-2xl">{config.title}</h1> : null}
    {config.introduction ? <p className="max-w-2xl whitespace-pre-line text-lg leading-relaxed text-soft">{config.introduction}</p> : null}
  </div>;
  return <section className="container-site flex flex-col gap-16 break-words py-12 md:py-20">
    {config.model === "family" ? <>
      {config.image ? <div className="relative h-[300px] overflow-hidden rounded-3xl md:h-[560px]"><ResponsivePhoto src={config.image} alt={config.alt} priority /></div> : null}
      <div className="mx-auto max-w-3xl text-center [&_.eyebrow]:justify-center">{header}</div>
    </> : config.model === "editorial" ? <div className="grid items-center gap-10 md:grid-cols-2">
      {header}{config.image ? <div className="relative aspect-[4/5] overflow-hidden rounded-3xl"><ResponsivePhoto src={config.image} alt={config.alt} priority /></div> : null}
    </div> : config.model === "journey" ? <div className="grid gap-8 border-b-4 border-accent pb-12 md:grid-cols-[1fr_2fr]">
      <span aria-hidden="true" className="text-7xl font-black text-label">↗</span>{header}
      {config.image ? <div className="relative h-[360px] overflow-hidden rounded-3xl md:col-span-2"><ResponsivePhoto src={config.image} alt={config.alt} priority /></div> : null}
    </div> : config.model === "leadership" ? <div className="grid items-center gap-10 rounded-3xl bg-site-soft p-7 md:grid-cols-2 md:p-12">
      {header}{config.image ? <div className="relative aspect-square overflow-hidden rounded-full"><ResponsivePhoto src={config.image} alt={config.alt} priority /></div> : null}
    </div> : header}
    <AboutSections config={config} />
  </section>;
}
