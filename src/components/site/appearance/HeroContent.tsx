import type { HomeAppearance } from "@/lib/schemas/page-appearance";

export function HeroContent({ content, overlay = false }: { content: Pick<HomeAppearance["photo"], "title" | "description" | "buttons">; overlay?: boolean }) {
  if (!content.title && !content.description && !content.buttons.some((b) => b.label && b.href)) return null;
  return (
    <div className={`flex max-w-2xl flex-col gap-6 break-words ${overlay ? "rounded-3xl bg-black/75 p-6 text-white md:p-9 [&_a]:focus-visible:outline-white" : "text-ink"}`}>
      {content.title ? <h1 className="h-display break-words">{content.title}</h1> : null}
      {content.description ? <p className="whitespace-pre-line text-lg leading-relaxed">{content.description}</p> : null}
      {content.buttons.some((b) => b.label && b.href) ? <div className="flex flex-wrap gap-3">
        {content.buttons.filter((b) => b.label && b.href).map((button, index) => (
          <a key={index} href={button.href} className={`inline-flex min-h-11 items-center rounded-full px-6 py-3 font-extrabold ${index === 0 ? "bg-accent text-on-accent" : overlay ? "border-2 border-white text-white" : "border-2 border-ink text-ink"}`}>{button.label}</a>
        ))}
      </div> : null}
    </div>
  );
}

export const contentPosition = { left: "items-start text-left", center: "items-center text-center", right: "items-end text-right" };
