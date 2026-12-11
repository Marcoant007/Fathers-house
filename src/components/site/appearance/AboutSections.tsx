import Image from "next/image";
import type { AboutAppearance, AboutSection } from "@/lib/schemas/page-appearance";

function Photo({ src, alt, portrait = false }: { src: string; alt: string; portrait?: boolean }) {
  if (!src) return null;
  return <div className={`relative overflow-hidden rounded-3xl bg-site-photo ${portrait ? "aspect-[4/5]" : "aspect-[4/3]"}`}><Image src={src} alt={alt} fill sizes="(min-width: 768px) 600px, 100vw" className="object-cover" /></div>;
}
function Paragraph({ children }: { children: string }) {
  return children ? <p className="whitespace-pre-line text-[17px] leading-[1.65] text-soft">{children}</p> : null;
}
function SectionContent({ section, model }: { section: AboutSection; model: AboutAppearance["model"] }) {
  switch (section.kind) {
    case "gallery": return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{section.images.filter((i) => i.src).map((image) => <Photo key={image.id} src={image.src} alt={image.alt} />)}</div>;
    case "video": return section.src ? <video className="max-h-[700px] w-full rounded-3xl bg-black" src={section.src} poster={section.poster || undefined} controls playsInline preload="none" aria-label={section.title || "Vídeo institucional"} /> : null;
    case "verse": return <blockquote className="border-l-4 border-accent pl-6"><p className="whitespace-pre-line text-2xl leading-relaxed font-bold">{section.text}</p>{section.reference ? <cite className="mt-4 block text-soft">{section.reference}</cite> : null}</blockquote>;
    case "timeline": return <ol className="ml-3 flex flex-col gap-12 border-l-2 border-accent pl-8">{section.events.map((event) => <li key={event.id} className="relative grid gap-6 md:grid-cols-[1fr_2fr]">
      <span className="absolute top-2 -left-[41px] size-4 rounded-full bg-accent" />
      <div className="flex flex-col gap-3"><span className="text-4xl font-black">{event.year}</span><h3 className="text-xl font-extrabold">{event.title}</h3></div>
      <div className="flex flex-col gap-5"><Photo src={event.image} alt={event.title} /><Paragraph>{event.description}</Paragraph></div>
    </li>)}</ol>;
    case "leadership": return <div className="flex flex-col gap-10">
      <Paragraph>{section.text}</Paragraph>
      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">{section.people.map((person) => <article key={person.id} className={`flex flex-col gap-4 ${person.pastor && model === "leadership" ? "rounded-3xl bg-site-soft p-6 md:col-span-2 lg:col-span-2" : ""}`}>
        <Photo src={person.image} alt={person.name} portrait />
        {person.name ? <h3 className="text-2xl font-extrabold">{person.name}</h3> : null}
        {person.role ? <p className="font-bold text-label">{person.role}</p> : null}
        <Paragraph>{person.bio}</Paragraph>
      </article>)}</div>
      {section.video ? <video className="max-h-[650px] w-full rounded-3xl bg-black" src={section.video} controls playsInline preload="none" aria-label="Apresentação pastoral" /> : null}
    </div>;
    case "legal": return <dl className="grid grid-cols-1 gap-6 text-[15px] sm:grid-cols-2">{section.text.split("\n").filter(Boolean).map((line, i) => {
      const separator = line.indexOf(":");
      return <div key={i}><dt className="font-extrabold">{separator >= 0 ? line.slice(0, separator) : line}</dt>{separator >= 0 ? <dd className="mt-1 text-soft">{line.slice(separator + 1).trim()}</dd> : null}</div>;
    })}</dl>;
    default: return <><Photo src={section.image} alt={section.alt} /><Paragraph>{section.text}</Paragraph></>;
  }
}

export function AboutSections({ config }: { config: AboutAppearance }) {
  const institutional = config.model === "institutional";
  return <div className={institutional ? "grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-20" : config.model === "family" ? "grid gap-8 md:grid-cols-3" : "flex flex-col gap-16 md:gap-24"}>
    {config.sections.filter((s) => s.visible).map((section, index) => {
      const editorial = config.model === "editorial" && "image" in section && section.kind !== "legal" && section.image;
      const familyCard = config.model === "family" && ["mission", "vision", "values"].includes(section.kind);
      const wide = ["gallery", "video", "verse", "timeline", "legal"].includes(section.kind) || (section.kind === "leadership" && (section.people.length > 0 || !!section.video));
      return <section key={section.id} className={`flex flex-col gap-4 ${institutional && wide ? "md:col-span-2" : ""} ${config.model === "family" ? familyCard ? "rounded-3xl bg-site-soft p-7" : "md:col-span-3" : ""} ${section.kind === "legal" ? "border-t border-line pt-10" : ""} ${editorial ? "md:grid md:grid-cols-2 md:items-center md:gap-16" : ""}`}>
        {editorial && "image" in section ? <div className={index % 2 ? "md:order-2" : ""}><Photo src={section.image} alt={section.alt} /></div> : null}
        <div className={`flex flex-col gap-4 ${editorial ? "py-6 md:py-12" : ""}`}>
          {section.title ? <h2 className={institutional ? "text-xl font-extrabold uppercase" : "text-2xl font-black uppercase md:text-3xl"}>{section.title}</h2> : null}
          <SectionContent section={editorial && "image" in section ? { ...section, image: "" } : section} model={config.model} />
        </div>
      </section>;
    })}
  </div>;
}
