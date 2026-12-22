import { HomePresentation } from "@/components/site/appearance/HomePresentation";
import { readHomeAppearance } from "@/lib/page-appearance";
import { Ticker } from "@/components/site/Ticker";
import { buildTicker } from "@/lib/ticker";
import { LiveBlock } from "@/components/site/LiveBlock";
import { SectionHeader } from "@/components/site/SectionHeader";
import { RecentAlbums } from "@/components/site/RecentAlbums";
import { getRecentAlbums } from "@/lib/queries/albums";
import { EventCard } from "@/components/site/EventCard";
import { NoticeCard } from "@/components/site/NoticeCard";
import { AboutBlock } from "@/components/site/AboutBlock";
import { MinistryCoverflow } from "@/components/site/MinistryCoverflow";
import { VisitBlock } from "@/components/site/VisitBlock";
import { PodcastBlock } from "@/components/site/PodcastBlock";
import { GivingSection } from "@/components/site/GivingSection";
import { getServices } from "@/lib/queries/services";
import { getTickerEvents, getUpcomingEvents } from "@/lib/queries/events";
import { getActiveAnnouncements } from "@/lib/queries/announcements";
import { getPublicMinistries } from "@/lib/queries/ministries";
import { getSiteSettings } from "@/lib/queries/site-settings";
import { getFeaturedLive } from "@/lib/queries/live";
import { getVisibleGivingProjects } from "@/lib/queries/giving-projects";
import { formatServiceLabel, getNextService } from "@/lib/format";
import { DEFAULT_ABOUT_IMAGE, DEFAULT_HERO_IMAGE } from "@/lib/site-config";

// Reconstrói a cada minuto: o selo "ao vivo agora" da live, o próximo culto e
// os eventos dependem do horário, não só de alguém salvar algo no painel.
export const revalidate = 60;

export default async function Home() {
  const [services, events, announcements, ministries, settings, featuredLive, tickerEvents, tickerNotices, projects, albums] =
    await Promise.all([
    getServices(),
    getUpcomingEvents(3),
    getActiveAnnouncements(2),
    getPublicMinistries(),
    getSiteSettings(),
    getFeaturedLive(),
    getTickerEvents(),
    getActiveAnnouncements(4),
    getVisibleGivingProjects(),
    getRecentAlbums(),
  ]);
  const tickerItems = buildTicker({ services, events: tickerEvents, notices: tickerNotices });

  const nextService = getNextService(services);

  return (
    <>
      <HomePresentation config={readHomeAppearance(settings.homeAppearance)} classic={{
        nextServiceLabel: nextService ? formatServiceLabel(nextService) : null,
        address: settings.address,
        imageSrc: settings.heroImagePath ?? DEFAULT_HERO_IMAGE,
      }} />

      <Ticker items={tickerItems} liveNow={featuredLive?.status === "ao-vivo"} />

      {featuredLive ? (
        <section id="ao-vivo" className="scroll-mt-6 pt-12 md:pt-28">
          <LiveBlock live={featuredLive.live} status={featuredLive.status} />
        </section>
      ) : null}

      <section className="container-site flex flex-col gap-9 pt-12 md:pt-28">
        <SectionHeader eyebrow="Agenda" title="Próximos eventos" linkHref="/agenda" linkLabel="Ver agenda completa" />
        {events.length > 0 ? (
          <div className="grid grid-cols-1 gap-7 md:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <p className="text-soft">Nenhum evento publicado por enquanto.</p>
        )}
      </section>

      <section id="avisos" className="container-site flex flex-col gap-9 pt-12 md:pt-28">
        <SectionHeader eyebrow="Mural" title="Avisos da semana" />
        {announcements.length > 0 ? (
          <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
            {announcements.map((announcement) => (
              <NoticeCard key={announcement.id} announcement={announcement} />
            ))}
          </div>
        ) : (
          <p className="text-soft">Nenhum aviso no ar por enquanto.</p>
        )}
      </section>

      <RecentAlbums albums={albums} />

      {settings.spotify ? (
        <section id="podcast" className="scroll-mt-6 pt-12 md:pt-28">
          <PodcastBlock spotifyUrl={settings.spotify} />
        </section>
      ) : null}

      <section className="pt-12 md:pt-28">
        <AboutBlock
          title="Uma família construída sobre a Rocha."
          text="Somos uma igreja que acredita no poder da comunidade: um lugar para pertencer, crescer na fé e servir."
          imageSrc={settings.aboutImagePath ?? DEFAULT_ABOUT_IMAGE}
        />
      </section>

      {ministries.length > 0 ? (
        <section id="ministerios" className="container-site pt-12 md:pt-28">
          <div className="mb-7 flex flex-col items-center gap-3 text-center md:mb-10">
            <p className="eyebrow after:h-1 after:w-6 after:bg-(--eyebrow-bar) md:after:w-8">Ministérios</p>
            <h2 className="h-section">Encontre seu lugar</h2>
          </div>
          <MinistryCoverflow
            ministries={ministries.map(({ name, slug, icon, coverPath }) => ({ name, slug, icon, coverPath }))}
          />
        </section>
      ) : null}

      <section id="visite" className="pt-12 md:pt-28">
        <VisitBlock address={settings.address} mapsUrl={settings.mapsUrl} whatsapp={settings.whatsapp} />
      </section>

      {settings.pixKey || projects.length > 0 ? (
        <section id="contribua" className="scroll-mt-6 py-12 md:py-28">
          <GivingSection projects={projects} pixKey={settings.pixKey} financeEmail={settings.financeEmail} />
        </section>
      ) : null}
    </>
  );
}
