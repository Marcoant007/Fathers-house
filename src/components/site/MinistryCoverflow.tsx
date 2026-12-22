"use client";

import { Coverflow } from "./Coverflow";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ministryCover } from "@/lib/ministry-covers";
import { MinistryIcon } from "./MinistryIcon";
import styles from "./MinistryCoverflow.module.css";

type Ministry = { name: string; slug: string; icon: string | null; coverPath: string | null };

export function MinistryCoverflow({ ministries }: { ministries: Ministry[] }) {
  return (
    <Coverflow
      items={ministries}
      label="Ministérios"
      previousLabel="Ministério anterior"
      nextLabel="Próximo ministério"
      renderItem={(ministry, slot, select) => {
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
                onClick={select}
              />
            )}
          </div>
        );
      }}
      overlay={(active) => (
        <Link
          className={styles.link}
          href={`/ministerios#${active.slug}`}
          aria-label={`Conhecer ministério ${active.name}`}
          draggable={false}
        />
      )}
    />
  );
}
