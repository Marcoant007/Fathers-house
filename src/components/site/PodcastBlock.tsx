import { Button } from "@/components/site/Button";
import { SpotifyIcon } from "@/components/icons/SpotifyIcon";
import { toSpotifyPlayerUrl } from "@/lib/live-embed";

/**
 * "Ouça as mensagens": o podcast da igreja com o tocador do Spotify embutido
 * (dá play aqui mesmo, vê os episódios). Vem do link do Spotify em
 * Painel → Live → Canais fixos; sem link válido, o bloco não aparece.
 */
export function PodcastBlock({ spotifyUrl }: { spotifyUrl: string }) {
  const player = toSpotifyPlayerUrl(spotifyUrl);
  if (!player) return null;

  return (
    <div className="mx-5 grid grid-cols-1 items-center gap-8 overflow-hidden rounded-[32px] bg-band p-8 text-paper md:mx-20 md:grid-cols-[2fr_3fr] md:gap-12 md:p-14">
      <div className="flex flex-col gap-5">
        <span className="label-caps inline-flex items-center gap-2 self-start text-soft-dark">
          <SpotifyIcon size={16} className="text-[#1DB954]" /> Podcast
        </span>
        <h2 className="text-[28px] leading-[1.1] font-black uppercase md:text-[40px]">Ouça as mensagens</h2>
        <p className="text-lg leading-[1.6] text-soft-dark">
          As pregações dos nossos cultos no Spotify. Aperte o play aqui mesmo ou siga o podcast pra ouvir no caminho,
          no trabalho, onde você estiver.
        </p>
        <Button
          variant="outline-light"
          className="self-start"
          render={<a href={spotifyUrl} target="_blank" rel="noopener noreferrer" />}
        >
          <SpotifyIcon size={18} /> Seguir no Spotify
        </Button>
      </div>
      <iframe
        src={player}
        title="Podcast da igreja no Spotify"
        className="h-[352px] w-full rounded-2xl border-0"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"
      />
    </div>
  );
}
