"use client";

import Image from "next/image";
import type { AboutSection } from "@/lib/schemas/page-appearance";
import { WANDERSON_PROFILE } from "@/lib/site-config";
import { Coverflow } from "../Coverflow";
import styles from "./PastorCoverflow.module.css";

type People = Extract<AboutSection, { kind: "leadership" }>["people"];

export function PastorCoverflow({ people }: { people: People }) {
  return (
    <Coverflow
      items={people}
      label="Quadro de pastores"
      previousLabel="Pastor anterior"
      nextLabel="Próximo pastor"
      stageClass={styles.stage}
      renderItem={(person, slot, select) => (
        <div key={person.id} className={styles.portrait} data-slot={slot} data-depth={Math.abs(slot)}
          data-featured={person.pastor} aria-hidden={Math.abs(slot) >= 3}>
          {person.image ? (
            <span className={styles.photo}>
              <Image src={person.image} alt={slot === 0 ? person.name : ""} fill draggable={false}
                sizes={person.image === WANDERSON_PROFILE.image ? "360px" : "200px"}
                className={person.image === WANDERSON_PROFILE.image ? "origin-top translate-x-[7%] scale-[1.8] object-cover" : "object-cover object-[50%_25%]"} />
            </span>
          ) : (
            <span aria-hidden="true" className="text-4xl font-black uppercase text-label">
              {person.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("")}
            </span>
          )}
          {slot !== 0 && Math.abs(slot) < 3 && (
            <button type="button" tabIndex={-1} aria-label={`Mostrar ${person.name}`}
              className="absolute inset-0 cursor-pointer rounded-full" onClick={select} />
          )}
        </div>
      )}
      caption={(person) => (
        <article key={person.id} className="mx-auto mt-5 max-w-xl text-center [overflow-wrap:anywhere] md:mt-6">
          <h3 className="text-xl leading-tight font-extrabold tracking-tight text-balance md:text-2xl">{person.name}</h3>
          {person.role && <p className="mt-2 text-sm font-medium text-balance text-label md:text-base">{person.role}</p>}
          {person.bio && (
            <details className="mt-1">
              <summary className="cursor-pointer py-2 text-sm font-bold text-label focus-visible:outline-2">Biografia<span className="sr-only"> de {person.name}</span></summary>
              <p className="text-base leading-relaxed whitespace-pre-line text-soft">{person.bio}</p>
            </details>
          )}
        </article>
      )}
    />
  );
}
