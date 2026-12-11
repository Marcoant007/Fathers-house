import Image from "next/image";

export function ResponsivePhoto({ src, mobile, alt, priority = false }: { src: string; mobile?: string; alt: string; priority?: boolean }) {
  if (!src) return null;
  return (
    <picture>
      {mobile ? <source media="(max-width: 767px)" srcSet={mobile} /> : null}
      <Image src={src} alt={alt} fill sizes="100vw" className="object-cover" priority={priority} />
    </picture>
  );
}
