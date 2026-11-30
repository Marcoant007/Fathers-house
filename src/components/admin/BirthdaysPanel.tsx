import { Cake, MessageCircle } from "lucide-react";
import { cn } from "cn";
import { Panel } from "@/components/admin/Panel";
import type { UpcomingBirthday } from "@/lib/queries/volunteers";

const firstName = (name: string) => name.trim().split(/\s+/)[0];

function congratsUrl(person: UpcomingBirthday) {
  if (!person.phone) return null;
  const text = `Feliz aniversário, ${firstName(person.name)}! 🎉 Que Deus te abençoe muito nesse novo ano. Obrigado por servir com a gente!`;
  return `https://wa.me/${person.phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

/**
 * Aniversariantes dos próximos 30 dias nas equipes que a pessoa cuida. Quem
 * faz hoje aparece em destaque, com o botão de mandar parabéns no WhatsApp
 * (a mensagem vem pronta, mas quem envia é a própria pessoa, no WhatsApp dela).
 */
export function BirthdaysPanel({ people, showMinistries }: { people: UpcomingBirthday[]; showMinistries: boolean }) {
  const today = people.filter((p) => p.daysUntil === 0).length;

  return (
    <Panel className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <Cake size={20} strokeWidth={2.25} aria-hidden="true" /> Aniversariantes
        </h2>
        <p className="text-sm text-soft">
          {people.length === 0
            ? "Ninguém da equipe faz aniversário nos próximos 30 dias."
            : `Próximos 30 dias${today > 0 ? ` · ${today === 1 ? "1 pessoa faz" : `${today} pessoas fazem`} hoje!` : ""}`}
        </p>
      </div>

      {people.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {people.map((person) => {
            const isToday = person.daysUntil === 0;
            const url = isToday ? congratsUrl(person) : null;
            return (
              <li
                key={person.id}
                className={cn(
                  "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border-2 px-4 py-3",
                  isToday ? "border-accent bg-accent/15" : "border-line"
                )}
              >
                <span
                  className={cn(
                    "flex w-20 shrink-0 flex-col text-sm leading-tight",
                    isToday ? "font-extrabold" : "font-bold text-soft"
                  )}
                >
                  {person.when}
                  {person.when !== person.date ? <span className="text-xs font-bold text-soft">{person.date}</span> : null}
                </span>
                <span className="flex min-w-0 flex-[1_1_12rem] flex-col">
                  <span className="font-extrabold break-words">{person.name}</span>
                  <span className="text-sm text-soft">
                    {[
                      person.turning ? `${isToday ? "faz" : "vai fazer"} ${person.turning} anos` : null,
                      showMinistries ? person.ministries.join(" · ") : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                {url ? (
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Mandar parabéns para ${person.name} no WhatsApp`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-4 text-sm font-extrabold whitespace-nowrap text-on-accent"
                  >
                    <MessageCircle size={16} strokeWidth={2} aria-hidden="true" />
                    Mandar parabéns
                  </a>
                ) : isToday ? (
                  <span className="text-sm text-soft">Sem telefone</span>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </Panel>
  );
}
