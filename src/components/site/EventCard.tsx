import { RegisterButton } from "@/components/site/RegisterButton";
import { DateBadge } from "@/components/site/DateBadge";
import { EventImage } from "@/components/site/EventImage";
import { formatDateBadge, formatEventRange } from "@/lib/format";

type EventCardData = {
  title: string;
  slug: string;
  registrationMode?: string | null;
  startsAt: Date;
  endsAt: Date;
  hasEndTime?: boolean;
  location: string | null;
  registrationUrl: string | null;
  coverPath: string | null;
  category: { slug: string } | null;
};

export function EventCard({ event }: { event: EventCardData }) {
  const { day, month } = formatDateBadge(event.startsAt);
  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-line bg-card">
      <div className="relative flex h-[200px] items-center justify-center bg-sand text-sm font-bold text-soft">
        <EventImage event={event} sizes="(min-width: 768px) 33vw, 100vw" />
        <DateBadge day={day} month={month} className="absolute top-5 left-5" />
      </div>
      <div className="flex flex-col gap-2.5 p-7">
        <h3 className="text-[22px] font-extrabold">{event.title}</h3>
        <p className="text-[15px] text-soft">{formatEventRange(event.startsAt, event.endsAt, event.hasEndTime)}</p>
        {event.location ? <p className="text-[15px] text-soft">{event.location}</p> : null}
        <RegisterButton event={event} className="mt-2 self-start px-6 py-3 text-[15px]" />
      </div>
    </article>
  );
}
