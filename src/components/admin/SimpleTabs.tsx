"use client";

import { useState } from "react";
import { cn } from "cn";

/**
 * Abas do painel com cara de botão (borda, ícone, área de toque de 44px), pra
 * quem não é da área perceber que dá pra clicar. `badge` mostra um número ao
 * lado (ex.: quantos inscritos).
 */
export function SimpleTabs({
  tabs,
}: {
  tabs: { value: string; label: string; icon?: React.ReactNode; badge?: number; content: React.ReactNode }[];
}) {
  const [active, setActive] = useState(tabs[0]?.value);

  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const selected = active === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              id={`aba-${tab.value}`}
              aria-selected={selected}
              aria-controls={`painel-${tab.value}`}
              onClick={() => setActive(tab.value)}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-full border-2 px-5 text-[15px] font-extrabold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                selected ? "border-ink bg-ink text-paper" : "border-line bg-card text-ink hover:border-ink"
              )}
            >
              {tab.icon}
              {tab.label}
              {tab.badge !== undefined ? (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-extrabold",
                    selected ? "bg-paper text-ink" : "bg-accent text-on-accent"
                  )}
                >
                  {tab.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) =>
        tab.value === active ? (
          <div key={tab.value} role="tabpanel" id={`painel-${tab.value}`} aria-labelledby={`aba-${tab.value}`}>
            {tab.content}
          </div>
        ) : null
      )}
    </div>
  );
}
