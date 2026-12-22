import Link from "next/link";
import type { getRecentAlbums } from "@/lib/queries/albums";
import { AlbumCard } from "./AlbumCard";
import { SectionHeader } from "./SectionHeader";

export function RecentAlbums({ albums }: { albums: Awaited<ReturnType<typeof getRecentAlbums>> }) {
  if (!albums.length) return null;
  return (
    <section id="galeria" className="container-site flex flex-col gap-6 pt-12 md:gap-9 md:pt-28">
      <SectionHeader eyebrow="Galeria" title="Últimos álbuns" linkHref="/galeria" linkLabel="Ver toda a galeria" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-7">
        {albums.map((album, index) => {
          const wide = index === 0 && albums.length !== 2;
          return (
            <div key={album.slug} className={wide ? "col-span-2 md:col-span-1" : "min-w-0"}>
              <AlbumCard {...album} sizes={wide ? "(min-width: 768px) 33vw, 100vw" : "(min-width: 768px) 33vw, 50vw"} />
            </div>
          );
        })}
      </div>
      <Link href="/galeria" className="link-more self-start md:hidden">Ver toda a galeria →</Link>
    </section>
  );
}
