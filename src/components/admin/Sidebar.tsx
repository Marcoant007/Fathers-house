"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  LayoutDashboard,
  CalendarDays,
  Megaphone,
  Images,
  Palette,
  Users,
  Clock,
  UserCog,
  History,
  MessageCircleQuestion,
  ClipboardList,
  Radio,
  HandHeart,
  HeartHandshake,
  CalendarCheck,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import { Logo } from "@/components/site/Logo";

export type SidebarPermissions = {
  isAdmin: boolean;
  isEditor: boolean;
  isLeader: boolean;
  /** Cuida das inscrições de algum evento ("Quem cuida das inscrições"). */
  managesEvents: boolean;
  /** Tem papel (Admin/Mídia/Líder). Sem papel e só cuidando de evento, vê só Inscrições. */
  hasRoles: boolean;
};

const NAV_ITEMS: {
  href: string;
  label: string;
  icon: LucideIcon;
  show: (p: SidebarPermissions) => boolean;
}[] = [
  { href: "/backstage", label: "Visão geral", icon: LayoutDashboard, show: (p) => p.hasRoles },
  { href: "/backstage/eventos", label: "Eventos", icon: CalendarDays, show: (p) => p.isEditor || p.isLeader },
  { href: "/backstage/avisos", label: "Avisos", icon: Megaphone, show: (p) => p.isEditor || p.isLeader },
  { href: "/backstage/galeria", label: "Galeria", icon: Images, show: (p) => p.isEditor },
  { href: "/backstage/live", label: "Live", icon: Radio, show: (p) => p.isEditor },
  { href: "/backstage/inscricoes", label: "Inscrições", icon: ClipboardList, show: (p) => p.isEditor || p.isLeader || p.managesEvents },
  { href: "/backstage/escala", label: "Escala", icon: CalendarCheck, show: (p) => p.isEditor || p.isLeader },
  { href: "/backstage/voluntarios", label: "Voluntários", icon: HeartHandshake, show: (p) => p.isEditor || p.isLeader },
  { href: "/backstage/projetos", label: "Projetos", icon: HandHeart, show: (p) => p.isEditor },
  { href: "/backstage/aparencia", label: "Aparência", icon: Palette, show: (p) => p.isEditor },
  { href: "/backstage/ministerios", label: "Ministérios", icon: Users, show: (p) => p.isEditor },
  { href: "/backstage/cultos", label: "Cultos", icon: Clock, show: (p) => p.isEditor },
  { href: "/backstage/tira-duvidas", label: "Tira-dúvidas", icon: MessageCircleQuestion, show: (p) => p.isEditor },
  { href: "/backstage/equipe", label: "Equipe", icon: UserCog, show: (p) => p.isAdmin },
  { href: "/backstage/auditoria", label: "Auditoria", icon: History, show: (p) => p.isEditor },
];

type SidebarProps = {
  actorName: string;
  roleLabel: string;
  permissions: SidebarPermissions;
  /** Inscrições que a equipe ainda não abriu (FA-33). */
  newRegistrations?: number;
};

/**
 * Menu do painel. No computador fica fixo na lateral; no celular vira uma
 * barra no topo com o botão "Menu", que abre a mesma lista por cima da tela
 * (fecha ao escolher uma página, no "Fechar", no fundo escuro ou no Esc).
 */
export function Sidebar(props: SidebarProps) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const menuButton = menuButtonRef.current;
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      menuButton?.focus();
    };
  }, [open]);

  return (
    <>
      {/* Celular: barra do topo */}
      <div className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-ink px-5 py-3 text-paper md:hidden">
        <Link href="/backstage" aria-label="Visão geral do painel">
          <Logo onDark iconClassName="h-8" textClassName="text-sm text-paper" />
        </Link>
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="menu-painel"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-paper/40 px-4 text-sm font-extrabold hover:border-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
        >
          <Menu size={18} aria-hidden="true" /> Menu
        </button>
      </div>

      {/* Celular: menu aberto por cima da tela */}
      {open ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-ink/60"
          />
          <div
            id="menu-painel"
            role="dialog"
            aria-modal="true"
            aria-label="Menu do painel"
            className="absolute inset-y-0 left-0 flex w-[min(300px,85vw)] flex-col overflow-y-auto bg-ink text-paper shadow-2xl"
          >
            <div className="flex justify-end px-4 pt-4">
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-extrabold text-soft-dark hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
              >
                <X size={18} aria-hidden="true" /> Fechar
              </button>
            </div>
            <SidebarContent {...props} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      ) : null}

      {/* Computador: lateral fixa */}
      <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 flex-col overflow-y-auto bg-ink text-paper md:flex">
        <SidebarContent {...props} />
      </aside>
    </>
  );
}

function SidebarContent({
  actorName,
  roleLabel,
  permissions,
  newRegistrations = 0,
  onNavigate,
}: SidebarProps & { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <>
      <div className="flex flex-col gap-3 px-6 pt-8 pb-6">
        <Logo onDark iconClassName="h-10" textClassName="text-base text-paper" />
        <p className="label-caps text-soft-dark">Painel da equipe</p>
      </div>

      <nav aria-label="Páginas do painel" className="flex flex-1 flex-col gap-1 px-4">
        {NAV_ITEMS.filter((item) => item.show(permissions)).map((item) => {
          const active = item.href === "/backstage" ? pathname === item.href : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-4 py-3 text-[15px] font-extrabold",
                active ? "bg-accent text-on-accent" : "text-soft-dark hover:text-paper"
              )}
            >
              <Icon size={18} strokeWidth={2} aria-hidden="true" />
              {item.label}
              {item.href === "/backstage/inscricoes" && newRegistrations > 0 ? (
                <span
                  className={cn(
                    "ml-auto rounded-full px-2 py-0.5 text-xs font-extrabold",
                    active ? "bg-ink text-paper" : "bg-accent text-on-accent"
                  )}
                >
                  {newRegistrations}
                  <span className="sr-only"> novas inscrições</span>
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 flex items-center gap-3 border-t border-ink-line px-6 py-6">
        <UserButton />
        <div className="flex min-w-0 flex-col">
          <p className="truncate text-sm font-bold">{actorName}</p>
          <p className="text-xs text-soft-dark">{roleLabel}</p>
        </div>
      </div>

      <Link href="/" onClick={onNavigate} className="px-6 pb-8 text-sm font-bold text-soft-dark hover:text-paper">
        ← Ver o site
      </Link>
    </>
  );
}
