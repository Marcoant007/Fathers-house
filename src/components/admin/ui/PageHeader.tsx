import Link from "next/link";

/** Topo das páginas do painel: título, uma linha curta e os botões principais. */
export function PageHeader({
  title,
  subtitle,
  back,
  children,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  back?: { href: string; label: string };
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      {back ? (
        <Link href={back.href} className="self-start text-sm font-bold text-soft hover:text-ink">
          ← {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-2xl font-extrabold md:text-[28px]">{title}</h1>
          {subtitle ? <p className="text-[15px] text-soft">{subtitle}</p> : null}
        </div>
        {children ? <div className="flex flex-wrap items-center gap-3">{children}</div> : null}
      </div>
    </div>
  );
}
