"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import styles from "./MinistryCoverflow.module.css";

// A distância mais curta mantém os vizinhos dos dois lados na passagem do último para o primeiro.
function position(index: number, current: number, total: number) {
  const distance = (index - current + total) % total;
  return distance > total / 2 ? distance - total : distance;
}

type CoverflowProps<T> = {
  items: T[];
  label: string;
  previousLabel: string;
  nextLabel: string;
  stageClass?: string;
  renderItem: (item: T, slot: number, select: () => void) => ReactNode;
  overlay?: (active: T) => ReactNode;
  caption?: (active: T) => ReactNode;
};

export function Coverflow<T extends { name: string }>({
  items, label, previousLabel, nextLabel, stageClass, renderItem, overlay, caption,
}: CoverflowProps<T>) {
  const [selected, setSelected] = useState(0);
  const gesture = useRef<{ id: number; x: number } | null>(null);
  const dragged = useRef(false);
  const total = items.length;
  if (!total) return null;
  const current = selected % total;
  const active = items[current];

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
      aria-label={label}
      className={styles.flow}
      onKeyDown={(event) => {
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <div
        className={stageClass ?? styles.stage}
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
        {items.map((item, index) => {
          const slot = total === 2 ? index - current : position(index, current, total);
          if (Math.abs(slot) > 3) return null;
          return renderItem(item, slot, () => setSelected(index));
        })}
        {overlay?.(active)}
      </div>
      {caption?.(active)}
      {total > 1 && (
        <div className={styles.controls}>
          <button type="button" onClick={() => move(-1)} aria-label={previousLabel}>
            <ArrowLeft size={22} aria-hidden="true" />
          </button>
          <div className={styles.counter} aria-hidden="true">
            {String(current + 1).padStart(2, "0")}
            <div className={styles.progress}>
              <div style={{ width: `${100 / total}%`, transform: `translateX(${current * 100}%)` }} />
            </div>
            {String(total).padStart(2, "0")}
          </div>
          <button type="button" onClick={() => move(1)} aria-label={nextLabel}>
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
