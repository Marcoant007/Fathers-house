"use client";

import { useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { ministryCover } from "@/lib/ministry-covers";
import { MinistryIcon } from "./MinistryIcon";
import styles from "./MinistryCoverflow.module.css";

type Ministry = { name: string; slug: string; icon: string | null; coverPath: string | null };

// A distância mais curta mantém os vizinhos dos dois lados na passagem do último para o primeiro.
function position(index: number, current: number, total: number) {
  const distance = (index - current + total) % total;
  return distance > total / 2 ? distance - total : distance;
}

export function MinistryCoverflow({ ministries }: { ministries: Ministry[] }) {
  const [selected, setSelected] = useState(0);
  const gesture = useRef<{ id: number; x: number } | null>(null);
  const dragged = useRef(false);
  const total = ministries.length;
  if (!total) return null;
  const current = selected % total;
  const active = ministries[current];

  function move(step: number) {
    setSelected((index) => (index + step + total) % total);
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerId !== gesture.current?.id) return;
    const delta = event.clientX - gesture.current.x;
    gesture.current = null;
    event.currentTarget.style.removeProperty("--drag");
    if (event.type === "pointerup" && Math.abs(delta) >= 36) move(delta < 0 ? 1 : -1);
  }

  return (
    <div
      role="group"
      aria-roledescription="carrossel"
      aria-label="Ministérios"
      className={styles.flow}
      onKeyDown={(event) => {
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <div
        className={styles.stage}
        onDragStart={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          if (total < 2 || !event.isPrimary || event.button !== 0) return;
          dragged.current = false;
          gesture.current = { id: event.pointerId, x: event.clientX };
          (event.target as Element).setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (event.pointerId !== gesture.current?.id) return;
          const delta = event.clientX - gesture.current.x;
          if (Math.abs(delta) > 8) dragged.current = true;
          if (dragged.current) {
            event.currentTarget.style.setProperty("--drag", `${Math.max(-70, Math.min(70, delta / 2))}px`);
          }
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(event) => {
          if (dragged.current && event.detail > 0) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        {ministries.map((ministry, index) => {
          const slot = position(index, current, total);
          if (Math.abs(slot) > 3) return null;
          const cover = ministryCover(ministry);
          return (
            <div className={styles.card} key={ministry.slug} data-slot={slot} data-depth={Math.abs(slot)}>
              {cover && (
                <Image
                  src={cover.src}
                  alt=""
                  fill
                  sizes="(max-width: 680px) 78vw, (max-width: 1000px) 61vw, (max-width: 1280px) 45vw, 576px"
                  quality={90}
                  draggable={false}
                  className="object-cover"
                  style={{ objectPosition: cover.position }}
                />
              )}
              <div aria-hidden="true" className={styles.caption}>
                <span className={styles.icon}><MinistryIcon ministry={ministry} size={24} /></span>
                <span className={styles.name}>{ministry.name}</span>
                <span className={styles.more}>Conhecer ministério <ArrowUpRight size={19} /></span>
              </div>
              {slot !== 0 && Math.abs(slot) < 3 && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={`Mostrar ${ministry.name}`}
                  className="absolute inset-0 cursor-pointer"
                  onClick={() => setSelected(index)}
                />
              )}
            </div>
          );
        })}
        {/* O foco permanece no link enquanto as fotos se movem com as setas. */}
        <Link
          className={styles.link}
          href={`/ministerios#${active.slug}`}
          aria-label={`Conhecer ministério ${active.name}`}
          draggable={false}
        />
      </div>
      {total > 1 && (
        <div className={styles.controls}>
          <button type="button" onClick={() => move(-1)} aria-label="Ministério anterior">
            <ArrowLeft size={22} aria-hidden="true" />
          </button>
          <div className={styles.counter} aria-hidden="true">
            {String(current + 1).padStart(2, "0")}
            <div className={styles.progress}>
              <div style={{ width: `${100 / total}%`, transform: `translateX(${current * 100}%)` }} />
            </div>
            {String(total).padStart(2, "0")}
          </div>
          <button type="button" onClick={() => move(1)} aria-label="Próximo ministério">
            <ArrowRight size={22} aria-hidden="true" />
          </button>
          <span className="sr-only" aria-live="polite" aria-atomic="true">
            {active.name}, {current + 1} de {total}
          </span>
        </div>
      )}
    </div>
  );
}
