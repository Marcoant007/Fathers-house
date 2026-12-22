import Image from "next/image";
import { BEGINNINGS_PHOTOS, WORSHIP_PHOTO_2025 } from "@/lib/page-appearance";
import { DEFAULT_ABOUT_IMAGE } from "@/lib/site-config";
import { PastorCoverflow } from "./PastorCoverflow";
import type { AboutAppearance, AboutSection } from "@/lib/schemas/page-appearance";

function Photo({ src, alt }: { src: string; alt: string }) {
  if (!src) return null;
  return <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-site-photo"><Image src={src} alt={alt} fill sizes="(min-width: 768px) 600px, 100vw" className="object-cover" /></div>;
}
function Paragraph({ children }: { children: string }) {
  return children ? <p className="whitespace-pre-line text-[17px] leading-[1.65] text-soft">{children}</p> : null;
}
type PhotoSection = Extract<AboutSection, { kind: "gallery" }>;

function Gallery({ images, stacked = false }: { images: PhotoSection["images"]; stacked?: boolean }) {
  const photos = images.filter((image) => image.src);
  if (photos.length > 2) return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
    {photos.map((image) => <Photo key={image.id} src={image.src} alt={image.alt} />)}
  </div>;
  // As fotos de grupo e do culto têm formatos diferentes. Mantém todos no enquadramento.
  return <div className={stacked ? "grid gap-4" : "flex flex-col gap-5 sm:flex-row"}>
    {photos.map((image) => {
      const ratio = image.src === DEFAULT_ABOUT_IMAGE ? 2048 / 1365 : BEGINNINGS_PHOTOS.find((photo) => photo.src === image.src)?.ratio ?? 4 / 3;
      return <div key={image.id} style={{ aspectRatio: ratio, flexGrow: ratio }} className="relative min-w-0 overflow-hidden rounded-3xl bg-site-photo sm:basis-0">
        <Image src={image.src} alt={image.alt} fill sizes="(min-width: 640px) 65vw, 100vw" className="object-cover" />
      </div>;
    })}
  </div>;
}

function Leadership({ section }: { section: Extract<AboutSection, { kind: "leadership" }> }) {
  const people = section.people.filter((p) => p.name.trim());
  return <div className="flex flex-col gap-9 md:gap-12">
    {section.text && <p className="mx-auto max-w-3xl text-center text-base leading-relaxed text-balance whitespace-pre-line text-soft md:text-[17px] md:leading-7">{section.text}</p>}
    {people.length > 0 && <PastorCoverflow people={people} />}
    {section.video && <video className="max-h-[650px] w-full rounded-3xl bg-black" src={section.video} controls playsInline preload="none" aria-label="Apresentação pastoral" />}
  </div>;
}

function Memories({ events }: Pick<Extract<AboutSection, { kind: "timeline" }>, "events">) {
  return (
    <ol className="grid gap-7 md:flex md:gap-5">
      {events.map((event) => {
        const wide = event.image === WORSHIP_PHOTO_2025;
        return (
          <li key={event.id} className={`min-w-0 ${wide ? "md:flex-[4]" : "md:flex-[3]"}`}>
            {event.image && <Image src={event.image} alt={event.title} width={680} height={wide ? 382 : 510}
              sizes="(min-width: 768px) 40vw, 100vw" className="h-auto w-full rounded-3xl" />}
            {event.year && <p className="mt-4 flex items-center gap-2 text-sm font-bold text-label before:h-1 before:w-6 before:bg-accent">{event.year}</p>}
            {event.title && <h3 className="mt-1 text-lg font-extrabold">{event.title}</h3>}
            <Paragraph>{event.description}</Paragraph>
          </li>
        );
      })}
    </ol>
  );
}

function SectionContent({ section }: { section: AboutSection }) {
  switch (section.kind) {
    case "gallery": return <Gallery images={section.images} />;
    case "beliefs": return <>
      <Photo src={section.image} alt={section.alt} />
      <div className="flex max-w-3xl flex-col gap-4 text-[17px] leading-relaxed">
        {section.text.split(/\n\s*\n/).map((text, index) => <p key={index} className="whitespace-pre-line last:font-extrabold">{text}</p>)}
      </div>
    </>;
    case "video": return section.src ? <video className="max-h-[700px] w-full rounded-3xl bg-black" src={section.src} poster={section.poster || undefined} controls playsInline preload="none" aria-label={section.title || "Vídeo institucional"} /> : null;
    case "verse": return <blockquote className="border-l-4 border-accent pl-6"><p className="whitespace-pre-line text-2xl leading-relaxed font-bold">{section.text}</p>{section.reference ? <cite className="mt-4 block text-soft">{section.reference}</cite> : null}</blockquote>;
    case "timeline":
      if (section.id === "church-memories" && section.events.length === 3) return <Memories events={section.events} />;
      return <ol className="ml-3 flex flex-col gap-12 border-l-2 border-accent pl-8">{section.events.map((event) => <li key={event.id} className="relative grid gap-6 md:grid-cols-[1fr_2fr]">
      <span className="absolute top-2 -left-[41px] size-4 rounded-full bg-accent" />
      <div className="flex flex-col gap-3"><span className="text-4xl font-black">{event.year}</span><h3 className="text-xl font-extrabold">{event.title}</h3></div>
      <div className="flex flex-col gap-5"><Photo src={event.image} alt={event.title} /><Paragraph>{event.description}</Paragraph></div>
    </li>)}</ol>;
    case "leadership": return <Leadership section={section} />;
    case "legal": return <dl className="grid grid-cols-1 gap-6 text-[15px] sm:grid-cols-2">{section.text.split("\n").filter(Boolean).map((line, i) => {
      const separator = line.indexOf(":");
      return <div key={i}><dt className="font-extrabold">{separator >= 0 ? line.slice(0, separator) : line}</dt>{separator >= 0 ? <dd className="mt-1 text-soft">{line.slice(separator + 1).trim()}</dd> : null}</div>;
    })}</dl>;
    default: return <><Photo src={section.image} alt={section.alt} /><Paragraph>{section.text}</Paragraph></>;
  }
}

export function AboutSections({ config }: { config: AboutAppearance }) {
  const institutional = config.model === "institutional";
  const visible = config.sections.filter((s) => s.visible);
  const first = visible.findIndex((s) => s.id === "original-beginnings");
  const past = visible[first];
  const today = visible[first + 1];
  // A mídia pode mover, ocultar e substituir as fotos de cada época de forma independente.
  const pair = past?.kind === "gallery" && past.images.length === 2 && past.images.every((image) => image.src)
    && today?.kind === "gallery" && today.id === "church-today" && today.images.length === 1 && today.images[0].src;
  const heading = institutional ? "text-xl font-extrabold uppercase" : "text-2xl font-black uppercase md:text-3xl";
  return <div className={institutional ? "grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-20" : config.model === "family" ? "grid gap-8 md:grid-cols-3" : "flex flex-col gap-16 md:gap-24"}>
    {visible.map((section, index) => {
      if (pair && section === today) return null;
      if (pair && section === past) return (
        <div key={past.id} className="col-span-full grid items-end gap-8 md:grid-cols-[1fr_1.85fr]">
          {[past, today].map((group) => (
            <section key={group.id} className="flex min-w-0 flex-col gap-4">
              {group.title && <h2 className={heading}>{group.title}</h2>}
              <Gallery images={group.images} stacked />
            </section>
          ))}
        </div>
      );
      if (section.kind === "leadership" && !section.text && !section.video && !section.people.some((p) => p.name.trim())) return null;
      if (section.kind === "gallery" && !section.images.some((image) => image.src)) return null;
      if (section.kind === "timeline" && !section.events.length) return null;
      if (section.kind === "beliefs" && !section.image) return (
        <section key={section.id} className={`col-span-full grid gap-6 rounded-3xl bg-site-soft p-6 md:gap-12 md:p-12 ${section.title ? "lg:grid-cols-[1fr_2fr]" : ""}`}>
          {section.title && <h2 className="text-2xl font-black uppercase before:mb-5 before:block before:h-1 before:w-12 before:bg-accent md:text-4xl">{section.title}</h2>}
          <SectionContent section={section} />
        </section>
      );
      const editorial = config.model === "editorial" && "image" in section && section.kind !== "legal" && section.image;
      const familyCard = config.model === "family" && ["mission", "vision", "values"].includes(section.kind);
      const wide = ["gallery", "video", "verse", "timeline", "legal", "leadership", "beliefs"].includes(section.kind);
      return <section key={section.id} className={`flex flex-col gap-4 ${institutional && wide ? "md:col-span-2" : ""} ${config.model === "family" ? familyCard ? "rounded-3xl bg-site-soft p-7" : "md:col-span-3" : ""} ${section.kind === "legal" ? "border-t border-line pt-10" : ""} ${editorial ? "md:grid md:grid-cols-2 md:items-center md:gap-16" : ""}`}>
        {editorial && "image" in section ? <div className={index % 2 ? "md:order-2" : ""}><Photo src={section.image} alt={section.alt} /></div> : null}
        <div className={`flex flex-col ${editorial ? "py-6 md:py-12" : ""} ${section.kind === "leadership" ? "gap-5 py-4 text-center md:gap-6 md:py-6" : "gap-4"}`}>
          {section.title ? <h2 className={section.kind === "leadership"
            ? "flex items-center justify-center gap-3 text-base font-extrabold tracking-wide text-balance uppercase before:h-0.5 before:w-6 before:bg-accent after:h-0.5 after:w-6 after:bg-accent md:gap-5 md:text-[22px] md:before:w-10 md:after:w-10"
            : heading}>{section.title}</h2> : null}
          <SectionContent section={editorial && "image" in section ? { ...section, image: "" } : section} />
        </div>
      </section>;
    })}
  </div>;
}
