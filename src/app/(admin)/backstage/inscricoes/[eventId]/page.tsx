import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClipboardList, Download, QrCode, Search, Sparkles, UserCheck, Users } from "lucide-react";
import { cn } from "cn";
import { canChooseEventManagers, getActor, isEditor } from "@/lib/auth-and-audit";
import { prisma } from "@/lib/prisma";
import {
  canSeeRegistrations,
  getEventRegistrations,
  markRegistrationsSeen,
  purgeExpiredRegistrations,
} from "@/lib/registrations";
import {
  countByFilter,
  filterRegistrations,
  groupNotes,
  formatPhone,
  isRegistrationFilter,
  registrationState,
  spotsLeft,
  type RegistrationFilter,
} from "@/lib/registration-rules";
import { formatEventRange, formatRelative } from "@/lib/format";
import { Panel } from "@/components/admin/Panel";
import { RegistrationRowActions } from "@/components/admin/RegistrationRowActions";
import { EventManagersPanel } from "@/components/admin/EventManagersPanel";
import { RegistrationShareButtons } from "@/components/admin/RegistrationShareButtons";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatCard, StatStrip } from "@/components/admin/ui/StatCard";
import { HowItWorks } from "@/components/admin/ui/HowItWorks";
import {
  answerableFields,
  formatAnswer,
  matchesAnswer,
  readAnswersJson,
  readFormFields,
  summarizeAnswers,
  withGroupAnswers,
} from "@/lib/event-form";

export const metadata: Metadata = { title: "Inscritos" };

const STATE_LABELS = {
  open: { label: "Inscrições abertas", className: "bg-success/10 text-success" },
  full: { label: "Esgotado", className: "bg-danger/10 text-danger" },
  closed: { label: "Inscrições encerradas", className: "bg-sand text-soft" },
  disabled: { label: "Não publicado / sem formulário", className: "bg-sand text-soft" },
} as const;

const FILTER_LABELS: Record<RegistrationFilter, string> = {
  todos: "Todos",
  "primeira-vez": "Primeira vez",
  "ja-frequenta": "Já participou",
  presentes: "Presentes",
  faltam: "Ainda não chegaram",
  canceladas: "Canceladas",
};

export default async function InscritosPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ filtro?: string; busca?: string; resposta?: string }>;
}) {
  const { eventId } = await params;
  const query = await searchParams;
  const filter: RegistrationFilter = isRegistrationFilter(query.filtro) ? query.filtro : "todos";
  const search = (query.busca ?? "").slice(0, 80).trim();
  const actor = await getActor();
  const event = await prisma.event.findUnique({ where: { id: eventId }, include: { ministry: true } });
  if (!event || !canSeeRegistrations(actor, event)) notFound();

  await purgeExpiredRegistrations();
  // Acompanhante herda as respostas que não são "por pessoa" (ex.: horário), pra contar no resumo.
  const registrations = withGroupAnswers(readFormFields(event.formFields), await getEventRegistrations(event.id));
  // Guarda quem era novo antes de marcar como visto, pra destacar nesta visita.
  const newIds = new Set(registrations.filter((r) => !r.seenAt).map((r) => r.id));
  if (newIds.size > 0) await markRegistrationsSeen(event.id);

  // "Quem cuida das inscrições": Mídia/Admin e o líder do ministério escolhem.
  const chooseManagers = canChooseEventManagers(actor, event);
  const staff = chooseManagers
    ? await prisma.staffMember.findMany({
        where: { active: true },
        select: {
          id: true,
          name: true,
          roles: { select: { role: true, ministryId: true } },
          managedEvents: { where: { eventId: event.id }, select: { eventId: true } },
        },
        orderBy: { name: "asc" },
      })
    : [];
  const eventManagers = staff.filter((p) => p.managedEvents.length > 0).map(({ id, name }) => ({ id, name }));
  // Mídia/Admin e o líder deste ministério já veem tudo: não precisam entrar na lista.
  const managerCandidates = staff
    .filter((p) => p.managedEvents.length === 0)
    .filter((p) => !p.roles.some((r) => r.role === "ADMIN" || r.role === "MIDIA"))
    .filter((p) => !p.roles.some((r) => r.role === "LIDER" && r.ministryId === event.ministryId && event.ministryId))
    .map(({ id, name }) => ({ id, name }));

  const confirmed = registrations.filter((r) => r.status === "CONFIRMED");
  const people = confirmed.reduce((sum, r) => sum + r.partySize, 0);
  const present = confirmed.filter((r) => r.checkedInAt).reduce((sum, r) => sum + r.partySize, 0);
  const firstTimers = confirmed.filter((r) => r.firstTime).length;
  const left = spotsLeft(event.capacity, people);
  const stateKey = registrationState(event, people);
  const state = STATE_LABELS[stateKey];

  const filters = (Object.keys(FILTER_LABELS) as RegistrationFilter[]).filter(
    (f) => event.askFirstTime || (f !== "primeira-vez" && f !== "ja-frequenta")
  );
  const counts = countByFilter(registrations, search);

  // Perguntas extras (formulário personalizado): respostas na lista + resumo por opção.
  const fields = readFormFields(event.formFields);
  const answerable = answerableFields(fields);
  const summary = summarizeAnswers(fields, confirmed);
  // "?resposta=<idPergunta>.<opção>" vem do resumo ("Ver quem").
  const [answerFieldId, answerKey] = (query.resposta ?? "").split(".");
  const answerField = answerKey ? fields.find((f) => f.id === answerFieldId) : undefined;
  const answerLabel = answerField
    ? summary.find((s) => s.field.id === answerField.id)?.rows.find((row) => row.key === answerKey)?.label
    : undefined;
  const shown = filterRegistrations(registrations, filter, search).filter(
    (r) => !answerField || matchesAnswer(answerField, r.answers, answerKey)
  );
  const notes = groupNotes(registrations);
  // Quem veio com cada pessoa (pra excluir o grupo junto, ou avisar que não dá).
  const members = new Map<string, typeof registrations>();
  for (const r of registrations) {
    if (r.groupLeaderId) members.set(r.groupLeaderId, [...(members.get(r.groupLeaderId) ?? []), r]);
  }
  // Hoje cada pessoa é uma linha; a coluna "Pessoas" só aparece pras inscrições antigas (2+ numa linha).
  const showPartySize = registrations.some((r) => r.partySize > 1);
  const filtering = filter !== "todos" || search !== "" || !!answerField;
  const basePath = `/backstage/inscricoes/${event.id}`;
  const hrefFor = (f: RegistrationFilter, resposta?: string) => {
    const qs = new URLSearchParams();
    if (f !== "todos") qs.set("filtro", f);
    if (search) qs.set("busca", search);
    if (resposta) qs.set("resposta", resposta);
    const s = qs.toString();
    return s ? `${basePath}?${s}` : basePath;
  };

  const shareProps = {
    path: event.registrationMode === "INTERNAL" ? `/agenda/${event.slug}/inscricao` : `/agenda/${event.slug}`,
    title: event.title,
    when: formatEventRange(event.startsAt, event.endsAt, event.hasEndTime),
    location: event.location,
    limited: event.capacity !== null,
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: "/backstage/inscricoes", label: "Inscrições" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {event.title}
            <span className={cn("rounded-full px-3 py-1 text-xs font-extrabold", state.className)}>{state.label}</span>
          </span>
        }
        subtitle={
          <>
            {formatEventRange(event.startsAt, event.endsAt, event.hasEndTime)}
            {event.ministry ? ` · ${event.ministry.name}` : ""}
          </>
        }
      >
        <RegistrationShareButtons {...shareProps} />
        <a
          href={`/backstage/inscricoes/${event.id}/qrcode?formato=png`}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-line bg-card px-5 text-sm font-extrabold hover:border-ink"
        >
          <QrCode size={16} strokeWidth={2} aria-hidden="true" /> QR code
        </a>
        <a
          href={`/backstage/inscricoes/exportar?evento=${event.id}`}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-extrabold text-paper"
        >
          <Download size={16} strokeWidth={2} aria-hidden="true" /> Baixar planilha
        </a>
      </PageHeader>

      <StatStrip>
        <StatCard
          tone="green"
          icon={ClipboardList}
          value={confirmed.length}
          label={confirmed.length === 1 ? "inscrição" : "inscrições"}
          hint={newIds.size > 0 ? `${newIds.size} ${newIds.size === 1 ? "nova" : "novas"} desde a última visita` : undefined}
          href={hrefFor("todos")}
          selected={filter === "todos" && !search}
        />
        <StatCard
          tone="teal"
          icon={Users}
          value={people}
          of={event.capacity ? `/${event.capacity}` : undefined}
          label={event.capacity ? "pessoas (vagas)" : "pessoas, sem limite"}
          progress={event.capacity ? people / event.capacity : undefined}
          hint={event.capacity ? `${left} ${left === 1 ? "vaga sobrando" : "vagas sobrando"}` : undefined}
        />
        <StatCard
          tone="blue"
          icon={UserCheck}
          value={present}
          label={present === 1 ? "pessoa já chegou" : "pessoas já chegaram"}
          progress={people > 0 ? present / people : 0}
          href={hrefFor("presentes")}
          selected={filter === "presentes"}
        />
        {event.askFirstTime ? (
          <StatCard
            tone="amber"
            icon={Sparkles}
            value={firstTimers}
            label="primeira vez"
            hint={confirmed.length > 0 ? `${Math.round((100 * firstTimers) / confirmed.length)}% das inscrições` : undefined}
            href={hrefFor("primeira-vez")}
            selected={filter === "primeira-vez"}
          />
        ) : (
          <StatCard tone="amber" icon={Sparkles} value="—" label="primeira vez (não perguntado)" />
        )}
      </StatStrip>

      {summary.length > 0 && confirmed.length > 0 ? (
        <section aria-labelledby="resumo-respostas" className="flex flex-col gap-3">
          <h2 id="resumo-respostas" className="text-lg font-extrabold">
            Resumo das respostas
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {summary.map(({ field, total, rows }) => {
              const max = Math.max(1, ...rows.map((row) => row.count));
              return (
                <Panel key={field.id} className="flex flex-col gap-3">
                  <div>
                    <p className="font-extrabold">{field.label}</p>
                    <p className="text-sm text-soft">
                      {total} {total === 1 ? "pessoa respondeu" : "pessoas responderam"}
                    </p>
                  </div>
                  <ul className="flex flex-col gap-2">
                    {rows.map((row) => {
                      const key = `${field.id}.${row.key}`;
                      const active = answerField?.id === field.id && answerKey === row.key;
                      return (
                        <li key={row.key} className="flex items-center gap-3">
                          <div className="flex min-w-0 flex-1 flex-col gap-1">
                            <div className="flex items-baseline justify-between gap-2 text-sm">
                              <span className="truncate font-bold">{row.label}</span>
                              <span className="font-extrabold tabular-nums">{row.count}</span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-sand">
                              <div
                                className="h-full rounded-full bg-tint-teal-ink"
                                style={{ width: `${(100 * row.count) / max}%` }}
                              />
                            </div>
                          </div>
                          {row.count > 0 ? (
                            <Link
                              href={active ? hrefFor(filter) : hrefFor(filter, key)}
                              aria-current={active ? "true" : undefined}
                              className={cn(
                                "inline-flex min-h-10 shrink-0 items-center rounded-full border-2 px-3 text-xs font-extrabold",
                                active ? "border-tint-teal-ink bg-tint-teal-ink text-paper" : "border-line hover:border-ink"
                              )}
                            >
                              {active ? "Mostrando" : "Ver quem"}
                              <span className="sr-only"> escolheu {row.label}</span>
                            </Link>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                </Panel>
              );
            })}
          </div>
        </section>
      ) : null}

      {registrations.length > 0 ? (
        <div className="flex flex-col gap-4">
          <form action={basePath} className="flex flex-wrap items-end gap-3">
            {filter !== "todos" ? <input type="hidden" name="filtro" value={filter} /> : null}
            {answerField ? <input type="hidden" name="resposta" value={`${answerField.id}.${answerKey}`} /> : null}
            <label className="flex min-w-64 flex-1 flex-col gap-1 sm:max-w-md">
              <span className="sr-only">Procurar pessoa</span>
              <input
                type="search"
                name="busca"
                defaultValue={search}
                placeholder="Procurar nome ou WhatsApp"
                className="min-h-11 rounded-xl border-2 border-line bg-card px-4 text-[15px] focus:border-ink focus:outline-none"
              />
            </label>
            <button
              type="submit"
              className="flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-extrabold text-paper"
            >
              <Search size={18} strokeWidth={2} aria-hidden="true" /> Buscar
            </button>
            {filtering ? (
              <Link href={basePath} className="flex min-h-11 items-center px-3 text-[15px] font-extrabold text-soft underline hover:text-ink">
                Limpar filtros
              </Link>
            ) : null}
          </form>

          <nav aria-label="Filtrar inscritos" className="flex flex-col gap-2">
            <ul className="flex flex-wrap gap-2">
              {filters.map((f) => {
                const active = f === filter;
                return (
                  <li key={f}>
                    <Link
                      href={hrefFor(f)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center gap-2 rounded-full border-2 px-4 text-sm font-extrabold",
                        active
                          ? "border-tint-teal-ink bg-tint-teal-ink text-paper"
                          : "border-line bg-card hover:border-ink"
                      )}
                    >
                      {FILTER_LABELS[f]}
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs",
                          active ? "bg-card text-ink" : "bg-tint-teal text-tint-teal-ink"
                        )}
                      >
                        {counts[f]}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {answerField ? (
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <span>
                  Só quem respondeu <b>{answerField.label}</b>: <b>{answerLabel ?? "—"}</b>
                </span>
                <Link
                  href={hrefFor(filter)}
                  className="inline-flex min-h-10 items-center rounded-full border-2 border-line px-3 text-xs font-extrabold hover:border-ink"
                >
                  Tirar este filtro
                </Link>
              </p>
            ) : null}
          </nav>
        </div>
      ) : null}

      <Panel className="overflow-x-auto p-0">
        {registrations.length === 0 ? (
          <p className="p-8 text-soft">Ninguém se inscreveu ainda. Mande o link no WhatsApp ou divulgue o QR code.</p>
        ) : shown.length === 0 ? (
          <div className="flex flex-col items-start gap-3 p-8">
            <p className="text-soft">
              Ninguém encontrado
              {filter !== "todos" ? ` em “${FILTER_LABELS[filter]}”` : ""}
              {search ? ` com “${search}”` : ""}
              {answerField ? ` que responderam “${answerLabel ?? ""}”` : ""}.
            </p>
            <Link
              href={basePath}
              className="flex min-h-11 items-center rounded-full border-2 border-ink px-5 text-[15px] font-extrabold"
            >
              Mostrar todos os inscritos
            </Link>
          </div>
        ) : (
          <table className="w-full min-w-[720px] text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-xs font-extrabold text-soft uppercase">
                <th className="px-6 py-4">Nome</th>
                <th className="px-6 py-4">WhatsApp</th>
                {showPartySize ? <th className="px-6 py-4">Pessoas</th> : null}
                {event.askFirstTime ? <th className="px-6 py-4">1ª vez</th> : null}
                {answerable.length > 0 ? <th className="px-6 py-4">Respostas</th> : null}
                <th className="px-6 py-4">Inscrição</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => {
                const cancelled = r.status === "CANCELLED";
                return (
                  <tr key={r.id} className={cn("border-b border-line last:border-0", cancelled && "opacity-50")}>
                    <td className="px-6 py-4 font-bold">
                      {r.name}
                      {newIds.has(r.id) && !cancelled ? (
                        <span className="ml-2 rounded-full bg-tint-green px-2 py-0.5 text-xs font-extrabold text-tint-green-ink">
                          nova
                        </span>
                      ) : null}
                      {cancelled ? <span className="ml-2 text-xs font-extrabold text-danger">cancelada</span> : null}
                      {notes.get(r.id) ? (
                        <span className="mt-1 block text-sm font-normal text-soft">{notes.get(r.id)}</span>
                      ) : null}
                    </td>
                    <td className="px-6 py-4">
                      <a
                        href={`https://wa.me/${r.phone}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold underline decoration-accent decoration-2 underline-offset-4"
                      >
                        {formatPhone(r.phone)}
                      </a>
                    </td>
                    {showPartySize ? <td className="px-6 py-4">{r.partySize}</td> : null}
                    {event.askFirstTime ? (
                      <td className="px-6 py-4">
                        {r.firstTime ? (
                          <span className="rounded-full bg-tint-amber px-2.5 py-1 text-xs font-extrabold whitespace-nowrap text-tint-amber-ink">
                            1ª vez
                          </span>
                        ) : r.firstTime === false ? (
                          <span className="text-sm text-soft">já participou</span>
                        ) : (
                          "—"
                        )}
                      </td>
                    ) : null}
                    {answerable.length > 0 ? (
                      <td className="max-w-80 px-6 py-4 align-top text-sm">
                        {(() => {
                          const answers = readAnswersJson(r.answers);
                          // Acompanhante mostra também as respostas herdadas de quem inscreveu.
                          const lines = answerable
                            .map((f) => ({ f, text: formatAnswer(f, answers[f.id]) }))
                            .filter((line) => line.text);
                          return lines.length > 0 ? (
                            <dl className="flex flex-col gap-0.5">
                              {lines.map(({ f, text }) => (
                                <div key={f.id}>
                                  <dt className="inline text-soft">{f.label}: </dt>
                                  <dd className="inline font-bold break-words">{text}</dd>
                                </div>
                              ))}
                            </dl>
                          ) : (
                            <span className="text-soft">—</span>
                          );
                        })()}
                      </td>
                    ) : null}
                    <td className="px-6 py-4 text-sm text-soft">
                      {formatRelative(r.createdAt)}
                      {r.source === "qr" ? " · QR" : ""}
                    </td>
                    <td className="px-6 py-4">
                      <RegistrationRowActions
                        id={r.id}
                        name={r.name}
                        present={!!r.checkedInAt}
                        cancelled={cancelled}
                        listHref={basePath}
                        groupNames={(members.get(r.id) ?? []).map((m) => m.name)}
                        deleteBlockedBy={(members.get(r.id) ?? [])
                          .filter((m) => m.status === "CONFIRMED")
                          .map((m) => m.name)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Panel>

      {chooseManagers ? (
        <EventManagersPanel eventId={event.id} managers={eventManagers} candidates={managerCandidates} />
      ) : null}

      <HowItWorks>
        <p>
          <b>Mandar link no WhatsApp</b> abre o WhatsApp com a mensagem pronta (nome, data, local e link): é só escolher o
          grupo. <b>QR code</b> baixa a imagem pra post ou telão; pra impressão em tamanho grande, use a{" "}
          <a href={`/backstage/inscricoes/${event.id}/qrcode?formato=svg`} className="font-bold text-ink underline">
            versão em alta qualidade (SVG)
          </a>
          .
        </p>
        <p>
          Os cartões coloridos também filtram a lista. “Nova” marca quem se inscreveu desde a última vez que alguém abriu
          esta tela. Quem veio pelo QR code aparece com “· QR”.
        </p>
        <p>
          Na chegada, toque em <b>Marcar presença</b>. As inscrições (e os nomes de quem vem junto) são apagadas sozinhas
          90 dias depois do evento.
        </p>
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          <a href={`/agenda/${event.slug}/inscricao`} target="_blank" rel="noopener noreferrer" className="font-bold text-ink underline">
            Ver o formulário como o visitante vê
          </a>
          {isEditor(actor) ? (
            <Link href={`/backstage/eventos/${event.id}`} className="font-bold text-ink underline">
              Editar evento
            </Link>
          ) : null}
        </p>
      </HowItWorks>
    </div>
  );
}
