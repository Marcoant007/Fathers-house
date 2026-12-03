import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { FolderOpen, ImageOff, Images, Link2Off, Pencil } from "lucide-react";
import { isEditor, getActor } from "@/lib/auth-and-audit";
import { getAlbums } from "@/lib/queries/albums";
import { getUpcomingEvents } from "@/lib/queries/events";
import { Panel } from "@/components/admin/Panel";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatCard, StatStrip } from "@/components/admin/ui/StatCard";
import { HowItWorks } from "@/components/admin/ui/HowItWorks";
import { AlbumDialog } from "@/components/admin/AlbumDialog";
import { SaveSuccessDialog } from "@/components/admin/SaveSuccessDialog";

export const metadata: Metadata = { title: "Galeria" };

export default async function GaleriaAdminPage() {
  const actor = await getActor();
  const editor = isEditor(actor);
  if (!editor) {
    return <p className="text-soft">A galeria é cuidada pela Mídia. Fotos do seu ministério? Mande pra ela.</p>;
  }
  const [albums, events] = await Promise.all([getAlbums(), getUpcomingEvents(50)]);
  const onSite = albums.filter((a) => a.driveUrl).length;
  const noLink = albums.length - onSite;
  const noCover = albums.filter((a) => !a.coverPath).length;

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <SaveSuccessDialog messages={{ update: "Álbum atualizado!" }} />
      </Suspense>

      <PageHeader title="Galeria" subtitle="Álbuns de fotos dos cultos e eventos">
        <AlbumDialog
          events={events}
          triggerClassName="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-[15px] font-extrabold text-paper"
        />
      </PageHeader>

      <StatStrip cols={3}>
        <StatCard tone="green" icon={Images} value={onSite} label={onSite === 1 ? "álbum no site" : "álbuns no site"} />
        <StatCard
          tone={noLink ? "amber" : "neutral"}
          icon={Link2Off}
          value={noLink}
          label="sem link do Drive"
          hint={noLink ? "não aparecem no site ainda" : "todos com link ✓"}
        />
        <StatCard
          tone={noCover ? "blue" : "neutral"}
          icon={ImageOff}
          value={noCover}
          label="sem foto de capa"
          hint={noCover ? "aparecem com um quadro cinza" : "todos com capa ✓"}
        />
      </StatStrip>

      {albums.length === 0 ? (
        <Panel>
          <p className="text-soft">Nenhum álbum ainda. Clique em “Novo álbum” pra criar o primeiro.</p>
        </Panel>
      ) : (
        <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
          {albums.map((album) => (
            <Link key={album.id} href={`/backstage/galeria/${album.id}`} className="group flex flex-col gap-3">
              <div
                className={
                  "relative flex aspect-4/3 flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl text-soft " +
                  (album.coverPath ? "bg-sand" : "border-2 border-dashed border-[#D6D3CB] bg-paper")
                }
              >
                {album.coverPath ? (
                  <Image src={album.coverPath} alt="" fill sizes="240px" quality={90} className="object-cover" />
                ) : (
                  <>
                    <FolderOpen size={26} strokeWidth={1.5} aria-hidden="true" />
                    <span className="text-xs font-bold">{album.driveUrl ? "Ver no Drive" : "Sem link ainda"}</span>
                  </>
                )}
              </div>
              <div className="flex flex-col gap-0.5">
                <p className="font-bold">{album.title}</p>
                {!album.driveUrl ? (
                  <span className="w-fit rounded-full bg-tint-amber px-3 py-0.5 text-xs font-extrabold text-tint-amber-ink">
                    Falta o link do Drive
                  </span>
                ) : null}
                <span className="mt-1 inline-flex min-h-10 w-fit items-center gap-1.5 rounded-full border-2 border-line px-3 text-sm font-extrabold group-hover:border-ink">
                  <Pencil size={14} strokeWidth={2} aria-hidden="true" /> Abrir e editar
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
      <HowItWorks>
        <p>
          As fotos ficam no <b>Google Drive</b> da igreja; aqui você cria o álbum com o link da pasta e uma foto de capa.
          O álbum só aparece na Galeria do site depois que tiver o link do Drive.
        </p>
        <p>Fotos de um ministério? O líder manda pra Mídia, que cria o álbum.</p>
      </HowItWorks>
    </div>
  );
}
