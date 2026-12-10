/**
 * Peças dos formulários do painel (painel lateral): passos numerados, cartões
 * de escolha, "pílulas" e botão de salvar. Mesma cara do "Convidar para a
 * equipe". Os cartões e pílulas usam checkbox/radio de verdade por baixo (teclado
 * e leitor de tela) e funcionam controlados ou não (o visual vem do CSS :checked).
 */
import { Check, LoaderCircle, type LucideIcon } from "lucide-react";
import { cn } from "cn";

/** Seção do formulário: "① Título" + dica. */
export function FormStep({
  n,
  title,
  hint,
  optional,
  children,
}: {
  n: number;
  title: React.ReactNode;
  hint?: React.ReactNode;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-extrabold text-paper"
        >
          {n}
        </span>
        <div className="flex flex-col">
          <h3 className="text-base leading-7 font-extrabold">
            {title}
            {optional ? <span className="ml-1.5 text-sm font-bold text-soft">(opcional)</span> : null}
          </h3>
          {hint ? <p className="text-sm text-soft">{hint}</p> : null}
        </div>
      </div>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

/** Erro geral do envio, em destaque no topo do formulário. */
export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm font-bold text-danger">
      {message}
    </p>
  );
}

type InputProps = {
  type?: "checkbox" | "radio";
  name?: string;
  value?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: () => void;
  disabled?: boolean;
};

function HiddenInput({ type = "checkbox", name, value, checked, defaultChecked, onChange, disabled }: InputProps) {
  return (
    <input
      type={type}
      name={name}
      value={value}
      checked={checked}
      defaultChecked={checked === undefined ? defaultChecked : undefined}
      onChange={onChange ?? (checked !== undefined ? () => {} : undefined)}
      disabled={disabled}
      className="peer sr-only"
    />
  );
}

/**
 * Cartão grande de escolha: ícone, título, explicação e um ✓ quando marcado.
 * `children` aparece embaixo, dentro do cartão (ex.: a lista de ministérios
 * que só abre quando "Líder" está marcado).
 */
export function ChoiceCard({
  icon: Icon,
  title,
  hint,
  children,
  ...input
}: InputProps & {
  icon?: LucideIcon;
  title: React.ReactNode;
  hint?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-2xl border-2 border-line bg-card p-4 transition-colors hover:border-soft",
        "has-[>label>input:checked]:border-ink has-[>label>input:checked]:bg-sand/60",
        input.disabled && "opacity-50"
      )}
    >
      <label className="flex cursor-pointer items-start gap-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-ink">
        <HiddenInput {...input} />
        {Icon ? (
          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sand text-ink peer-checked:bg-ink peer-checked:text-paper"
          >
            <Icon size={20} strokeWidth={2} />
          </span>
        ) : null}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[15px] font-extrabold">{title}</span>
          {hint ? <span className="text-sm text-soft">{hint}</span> : null}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            "mt-1 flex size-6 shrink-0 items-center justify-center border-2 border-line text-transparent peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper",
            input.type === "radio" ? "rounded-full" : "rounded-md"
          )}
        >
          <Check size={14} strokeWidth={3} />
        </span>
      </label>
      {children}
    </div>
  );
}

/** Opção curta em formato de pílula (dias da semana, ministérios, funções…). */
export function ChoicePill({
  hidden,
  block,
  children,
  ...input
}: InputProps & { hidden?: boolean; block?: boolean; children: React.ReactNode }) {
  return (
    <label
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-line bg-card px-4 text-sm font-bold transition-colors hover:border-ink",
        "has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink",
        block && "w-full rounded-xl py-2",
        hidden && "hidden"
      )}
    >
      <HiddenInput {...input} />
      <Check size={14} strokeWidth={3} aria-hidden="true" className="hidden shrink-0 peer-checked:block" />
      <span>{children}</span>
    </label>
  );
}

/** Caixa de "subescolha" dentro de um ChoiceCard marcado. */
export function ChoiceDetails({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-4">
      <p className="text-sm font-extrabold">{title}</p>
      {children}
    </div>
  );
}

/** Botão principal do rodapé, com ícone e "Salvando…" enquanto envia. */
export function SubmitButton({
  pending,
  disabled,
  icon: Icon = Check,
  pendingLabel = "Salvando…",
  children,
}: {
  pending: boolean;
  disabled?: boolean;
  icon?: LucideIcon;
  pendingLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending}
      className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-6 text-[15px] font-extrabold text-paper disabled:opacity-40"
    >
      {pending ? (
        <LoaderCircle size={18} strokeWidth={2} aria-hidden="true" className="animate-spin" />
      ) : (
        <Icon size={18} strokeWidth={2} aria-hidden="true" />
      )}
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Texto à esquerda do botão no rodapé: o que falta ou o resumo do que vai ser salvo. */
export function FooterNote({ missing, children }: { missing?: string | null; children?: React.ReactNode }) {
  return (
    <p className="text-sm" aria-live="polite">
      {missing ? <span className="text-soft">{missing}</span> : children}
    </p>
  );
}

/** Classe do rodapé com texto à esquerda e botão à direita. */
export const footerWithNoteClass = "flex-col gap-3 sm:flex-row sm:items-center sm:justify-between";
