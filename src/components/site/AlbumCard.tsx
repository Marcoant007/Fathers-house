import Link from "next/link";
import Image from "next/image";
import { FolderOpen } from "lucide-react";
import { formatAlbumDate } from "@/lib/format";

export function AlbumCard({
  slug,
  title,
  takenOn,
  coverPath,
  sizes = "(min-width: 768px) 25vw, 50vw",
}: {
  slug: string;
  title: string;
  takenOn: Date | null;
  coverPath: string | null;
  sizes?: string;
}) {
  return (
    <Link href={`/galeria/${slug}`} className="group flex flex-col gap-3 rounded-3xl [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-4">
      <div className="relative flex aspect-4/3 flex-col items-center justify-center gap-2 overflow-hidden rounded-3xl bg-site-photo text-soft">
        {coverPath ? (
          <Image src={coverPath} alt="" fill sizes={sizes} quality={90} className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105" />
        ) : (
          <FolderOpen size={28} strokeWidth={1.5} aria-hidden="true" />
        )}
      </div>
      <div className="flex flex-col gap-0.5">
        <h3 className="font-extrabold md:text-lg">{title}</h3>
        {takenOn ? (
          <p className="text-sm text-soft">
            {formatAlbumDate(takenOn)}
          </p>
        ) : null}
      </div>
    </Link>
  );
}
