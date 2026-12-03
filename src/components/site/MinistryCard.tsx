import Image from "next/image";
import type { Ministry } from "@/generated/prisma/client";
import { Button } from "@/components/site/Button";
import { MinistryIcon } from "@/components/site/MinistryIcon";
import { ministryCover } from "@/lib/ministry-covers";

export function MinistryCard({ ministry }: { ministry: Ministry }) {
  const whatsappUrl = ministry.whatsapp
    ? `https://wa.me/${ministry.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
        `Olá! Quero fazer parte do ministério ${ministry.name}.`
      )}`
    : null;
  const cover = ministryCover(ministry);

  return (
    <article id={ministry.slug} className="flex flex-col gap-3 overflow-hidden rounded-3xl border border-line bg-card">
      {cover ? (
        <div className="relative h-45 w-full bg-site-photo">
          <Image
            src={cover.src}
            alt={cover.alt}
            fill
            sizes="(min-width: 768px) 33vw, 100vw"
            quality={90}
            className="object-cover"
            style={{ objectPosition: cover.position }}
          />
        </div>
      ) : null}
      <div className="flex flex-col gap-3 p-8">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent">
            <MinistryIcon ministry={ministry} size={22} />
          </span>
          <h3 className="min-w-0 text-xl font-extrabold break-words hyphens-auto">{ministry.name}</h3>
        </div>
        {ministry.description ? <p className="text-[15px] leading-[1.55] text-soft">{ministry.description}</p> : null}
        {ministry.schedule ? <p className="label-caps text-soft">{ministry.schedule}</p> : null}
        {whatsappUrl ? (
          <Button
            variant="outline"
            className="mt-2 self-start px-6 py-3 text-[15px]"
            render={<a href={whatsappUrl} target="_blank" rel="noopener noreferrer" />}
          >
            Quero fazer parte
          </Button>
        ) : null}
      </div>
    </article>
  );
}
