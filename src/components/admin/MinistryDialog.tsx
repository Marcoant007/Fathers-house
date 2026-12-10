"use client";

import { useActionState, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Ministry } from "@/generated/prisma/client";
import { CalendarDays, Globe, ListOrdered } from "lucide-react";
import { FormField, fieldInputClass } from "@/components/admin/FormField";
import { ChoiceCard, FormError, FormStep, SubmitButton } from "@/components/admin/ui/FormKit";
import { ImageDrop } from "@/components/admin/ImageDrop";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createMinistry, updateMinistry, type MinistryActionState } from "@/lib/actions/ministries";
import { useFormSubmit } from "@/lib/use-form-submit";
import { MINISTRY_ICONS, iconFromName } from "@/lib/ministry-icons";
import { MinistryIcon } from "@/components/site/MinistryIcon";
import { cn } from "cn";

const OPTION_CLASS =
  "flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-line bg-card px-3 py-2 text-sm font-bold hover:border-ink has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink has-[:focus-visible]:ring-offset-2";

export function MinistryDialog({
  ministry,
  trigger,
  triggerClassName,
}: {
  ministry?: Ministry;
  trigger: React.ReactNode;
  triggerClassName?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [coverPath, setCoverPath] = useState<string | null>(ministry?.coverPath ?? null);
  // Só pra mostrar qual ícone o "Automático" vai usar enquanto a pessoa digita o nome.
  const [nameDraft, setNameDraft] = useState(ministry?.name ?? "");
  const autoIcon = MINISTRY_ICONS.find((i) => i.key === iconFromName(nameDraft))!;
  const action = ministry ? updateMinistry.bind(null, ministry.id) : createMinistry;
  const [state, formAction, pending] = useActionState<MinistryActionState, FormData>(action, undefined);
  const { formProps, fieldErrors } = useFormSubmit(state, formAction);

  useEffect(() => {
    if (open && state && !state.error) {
      setOpen(false);
      router.push(`${pathname}?saved=${ministry ? "update" : "create"}`);
    }
  }, [state, open, router, pathname, ministry]);

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next && !ministry) {
      // limpa depois da animação de fechar, pra não trocar o conteúdo à vista
      setTimeout(() => {
        setCoverPath(null);
        setNameDraft("");
      }, 200);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger className={triggerClassName}>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{ministry ? "Editar ministério" : "Novo ministério"}</DialogTitle>
          <DialogDescription className="text-[15px] text-soft">
            Um ministério pode aparecer no site, ter equipe com escala, ou os dois.
          </DialogDescription>
        </DialogHeader>
        <form {...formProps} className="flex flex-col gap-8 pt-2">
          <FormError message={state?.error} />

          <FormStep n={1} title="Qual o ministério?">
            <FormField label="Nome" htmlFor="name" error={fieldErrors?.name}>
              <input
                id="name"
                name="name"
                placeholder="ex.: Kids"
                defaultValue={ministry?.name}
                onInput={(e) => setNameDraft(e.currentTarget.value)}
                className={fieldInputClass(!!fieldErrors?.name)}
                required
              />
            </FormField>
          </FormStep>

          <FormStep n={2} title="Pra que serve?" hint="Pode marcar os dois. Kids, por exemplo, tem página e escala.">
            <ChoiceCard
              icon={Globe}
              name="showOnSite"
              title="Aparece no site"
              hint="Ganha um cartão na página Ministérios e na página inicial, e o tira-dúvidas fala dele."
              defaultChecked={ministry?.showOnSite ?? true}
            />
            <ChoiceCard
              icon={CalendarDays}
              name="hasRoster"
              title="Tem equipe de voluntários com escala"
              hint="Marque pra montar a equipe dele em Voluntários e Escala. Desmarcar não apaga ninguém nem escalas antigas."
              defaultChecked={ministry?.hasRoster ?? false}
            />
            <ChoiceCard
              icon={ListOrdered}
              name="rosterPriority"
              title="Prioridade na escala"
              hint="Monta a escala primeiro. Quem for escalado nele num dia não entra em outro ministério no mesmo dia (ex.: Recepção & Staff)."
              defaultChecked={ministry?.rosterPriority ?? false}
            />
          </FormStep>

          <FormStep n={3} title="Como aparece no site">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-extrabold">Ícone</legend>
              <p className="text-sm text-soft">
                Aparece junto do nome. Deixe em “Automático” pra escolher pelo nome, ou toque em outro.
              </p>
              {fieldErrors?.icon ? <p className="text-sm font-bold text-danger">{fieldErrors.icon}</p> : null}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <label className={cn(OPTION_CLASS, "col-span-2 sm:col-span-3")}>
                  <input type="radio" name="icon" value="" defaultChecked={!ministry?.icon} className="sr-only" />
                  <MinistryIcon iconKey={autoIcon.key} size={18} className="shrink-0" />
                  <span>
                    Automático <span className="font-normal opacity-75">(agora: {autoIcon.label})</span>
                  </span>
                </label>
                {MINISTRY_ICONS.map((icon) => (
                  <label key={icon.key} className={OPTION_CLASS}>
                    <input
                      type="radio"
                      name="icon"
                      value={icon.key}
                      defaultChecked={ministry?.icon === icon.key}
                      className="sr-only"
                    />
                    <MinistryIcon iconKey={icon.key} size={18} className="shrink-0" />
                    <span className="leading-tight">{icon.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <FormField label="Foto (opcional)">
              <ImageDrop value={coverPath} name="coverPath" pathPrefix="ministerios" onChange={setCoverPath} />
            </FormField>
            <FormField label="Descrição" htmlFor="description">
              <textarea
                id="description"
                name="description"
                rows={3}
                placeholder="Uma ou duas frases sobre o que o ministério faz."
                defaultValue={ministry?.description ?? ""}
                className={fieldInputClass() + " h-auto py-3"}
              />
            </FormField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Horário (opcional)" htmlFor="schedule">
                <input
                  id="schedule"
                  name="schedule"
                  placeholder="ex.: Sábados, 19h"
                  defaultValue={ministry?.schedule ?? ""}
                  className={fieldInputClass()}
                />
              </FormField>
              <FormField label="WhatsApp do líder (opcional)" htmlFor="whatsapp" error={fieldErrors?.whatsapp}>
                <input
                  id="whatsapp"
                  name="whatsapp"
                  placeholder="5527999999999"
                  defaultValue={ministry?.whatsapp ?? ""}
                  className={fieldInputClass(!!fieldErrors?.whatsapp)}
                />
              </FormField>
            </div>
            <FormField label="Posição na lista" htmlFor="sortOrder">
              <input
                id="sortOrder"
                name="sortOrder"
                type="number"
                defaultValue={ministry?.sortOrder ?? 0}
                className={fieldInputClass() + " w-32"}
              />
              <p className="text-sm text-soft">Número menor aparece primeiro.</p>
            </FormField>
          </FormStep>

          <DialogFooter>
            <SubmitButton pending={pending}>{ministry ? "Salvar ministério" : "Criar ministério"}</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
