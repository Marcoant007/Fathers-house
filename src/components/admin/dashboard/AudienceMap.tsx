"use client";

import { useState } from "react";
import { Globe, MapPin } from "lucide-react";
import type { AnalyticsData } from "@/lib/queries/site-analytics";
import maps from "./map-shapes.json";

type Geography = NonNullable<AnalyticsData["geo"]>;
type Scope = keyof Geography;
type Place = Geography["world"]["places"][number];
type Shape = { x: number; y: number; d: string };

const number = new Intl.NumberFormat("pt-BR");
const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

function visits(count: number) {
  return count === 1 ? "1 visita" : `${number.format(count)} visitas`;
}

// Os pontos são referências geográficas da região inteira, sem coordenadas de visitantes.
function Atlas({ places, scope, active, select }: {
  places: Place[];
  scope: Scope;
  active: Place;
  select: (code: string) => void;
}) {
  const world = scope === "world";
  const width = world ? 900 : 600;
  const shapes: Record<string, Shape> = maps[scope];
  const byCode = new Map(places.map((place) => [place.code, place]));
  const top = places[0].count;
  const pin = shapes[active.code];
  const markers = places.filter((p) => shapes[p.code] && p !== active);
  if (pin) markers.push(active);

  return (
    <div className="relative mx-auto w-full max-w-[940px]">
      {/* A lista de botões ao lado oferece os mesmos dados e controles por teclado. */}
      <svg viewBox={`0 0 ${width} 460`} className="w-full max-h-[420px]" aria-hidden="true">
        {Object.entries(shapes).map(([code, shape]) => {
          const place = byCode.get(code);
          const intensity = place ? 24 + 72 * Math.log1p(place.count) / Math.log1p(top) : 0;
          const fill = active.code === code ? "var(--map-color)"
            : `color-mix(in srgb, var(--map-color) ${intensity}%, #41474e)`;
          return (
            <path key={code} d={shape.d} stroke="#1b1e23" strokeWidth=".7" fill={fill}
              className={place ? "cursor-pointer" : undefined}
              onPointerEnter={place ? (e) => { if (e.pointerType === "mouse") select(code); } : undefined}
              onClick={place ? () => select(code) : undefined} />
          );
        })}
        {markers.map(({ code, count, label }) => {
          const { x, y } = shapes[code];
          const radius = 3 + (world ? 10 : 7) * Math.sqrt(count / top);
          return (
            <g key={code} transform={`translate(${x} ${y})`} className="cursor-pointer"
              onPointerEnter={(e) => { if (e.pointerType === "mouse") select(code); }}
              onClick={() => select(code)}>
              <title>{label} · {visits(count)}</title>
              <circle r={radius + 6} fill="var(--map-color)" opacity={code === active.code ? .55 : .2} />
              <circle r={radius} fill={code === active.code ? "white" : "var(--map-color)"} stroke="#18191b" strokeWidth="1.6" />
            </g>
          );
        })}
      </svg>
      {pin && (
        <div className="pointer-events-none absolute inset-0 mx-auto hidden @lg:block"
          aria-hidden="true" style={{ maxWidth: 420 * width / 460 }}>
          <div className="absolute w-max max-w-[44%] -translate-y-1/2 rounded-xl bg-white px-3 py-2 text-xs text-ink shadow-lg"
            style={{
              top: `${Math.max(15, Math.min(85, pin.y / 4.6))}%`,
              ...(pin.x > width / 2 ? { right: `${104 - pin.x * 100 / width}%` } : { left: `${4 + pin.x * 100 / width}%` }),
            }}>
            <b className="block text-[13px]">{active.label}</b>
            {visits(active.count)}
          </div>
        </div>
      )}
    </div>
  );
}

function Area({ scope, report, total }: { scope: Scope; report: Geography[Scope]; total: number }) {
  const [selected, setSelected] = useState<string>();
  const { places, unknown } = report;
  const active = places.find((p) => p.code === selected) ?? places[0];
  const world = scope === "world";
  const showPercent = world && total > 0;
  if (!active) return (
    <p className="rounded-xl bg-sand p-4 text-sm text-soft">
      {world ? "Sem países identificados neste período." : "Sem estados identificados neste período."}
    </p>
  );

  return (
    <div className="grid gap-4 @min-[780px]:grid-cols-[minmax(0,2.35fr)_minmax(290px,1fr)]">
      <div className="flex min-w-0 flex-col justify-between gap-3 overflow-hidden rounded-[22px] bg-[radial-gradient(ellipse_at_center,#292d33,#16181c)] py-5 text-white">
        <dl className="flex flex-wrap gap-x-6 gap-y-2 px-5 text-xs text-white/80">
          <div>
            <dt>{world ? "Visitas ao site" : "Visitas no Brasil"}</dt>
            <dd className="text-2xl font-extrabold text-[var(--map-color)]">{number.format(total)}</dd>
          </div>
          <div className="border-l border-white/20 pl-6">
            <dt>{world ? "Países" : "UFs"}</dt>
            <dd className="text-2xl font-extrabold text-white">{places.length}</dd>
          </div>
        </dl>
        <Atlas places={places} scope={scope} active={active} select={setSelected} />
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 text-xs text-white/80">
          <span aria-live="polite" className="text-sm font-semibold text-white">
            <b className="text-[var(--map-color)]">{active.label}</b> · {visits(active.count)}
            {showPercent && ` · ${percent.format(active.count / total)}`}
          </span>
          <span>Localização aproximada</span>
        </div>
      </div>
      <section className="flex min-w-0 flex-col rounded-[22px] border border-line p-4 @min-[780px]:[contain:size]">
        <h4 className="mb-3 font-extrabold">{world ? "Visitas por país" : "Visitas por UF"}</h4>
        <ol className="max-h-72 overflow-y-auto @min-[780px]:max-h-none @min-[780px]:flex-1">
          {places.map(({ code, label, count }) => (
            <li key={code}>
              <button type="button" aria-pressed={active.code === code}
                onClick={() => setSelected(code)}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl p-2 text-left text-[13px] font-semibold hover:bg-sand focus-visible:-outline-offset-2 aria-pressed:bg-accent/20">
                <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-white text-xs font-bold">{code}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-1">
                    <span>{label}</span>
                    <span className="tabular-nums">
                      <b>{number.format(count)}</b>
                      {showPercent && <span className="ml-1 text-xs text-soft">{percent.format(count / total)}</span>}
                    </span>
                  </span>
                  <span aria-hidden="true" className="mt-1.5 block h-1.5 rounded-full bg-black/10">
                    <span className="block h-full min-w-1 rounded-full bg-accent" style={{ width: 100 * count / places[0].count + "%" }} />
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        {unknown > 0 && <p className="mt-2 border-t border-line pt-2 text-xs text-soft">
          {visits(unknown)} sem {world ? "país identificado" : "UF identificada"}.
        </p>}
      </section>
    </div>
  );
}

export function AudienceMap({ geo, total }: { geo: AnalyticsData["geo"]; total: number }) {
  const [scope, setScope] = useState<Scope>("world");
  const brazil = geo?.world.places.find((p) => p.code === "BR");
  return (
    <section className="mt-6" aria-label="Origem das visitas">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-extrabold">De onde vêm as visitas?</h3>
        {geo && brazil && (
          <div className="flex rounded-2xl bg-sand p-1" role="group" aria-label="Área do mapa">
            {(["world", "br"] as const).map((option) => {
              const Icon = option === "world" ? Globe : MapPin;
              return <button type="button" key={option} onClick={() => setScope(option)} aria-pressed={option === scope}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-sm font-bold aria-pressed:bg-ink aria-pressed:text-white">
                <Icon size={16} aria-hidden="true" />{option === "world" ? "Mundo" : "Brasil"}
              </button>;
            })}
          </div>
        )}
      </div>
      {geo ? (
        <Area key={scope} scope={scope} report={geo[scope]} total={scope === "world" ? total : (brazil?.count ?? 0)} />
      ) : (
        <p className="text-sm text-soft">Os dados por país estão indisponíveis no momento.</p>
      )}
      {geo && <p className="mt-2 text-xs text-soft">
        {scope === "br" && "A soma das sessões por UF pode diferir do total do Brasil no GA4. "}
        Mapas de Natural Earth e IBGE.
      </p>}
    </section>
  );
}
