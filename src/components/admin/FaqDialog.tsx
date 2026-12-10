"use client";

import { useActionState, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { FaqEntry } from "@/generated/prisma/client";
import { MessageCircle, Power, Star } from "lucide-react";
import { FormField, fieldInputClass } from "@/components/admin/FormField";
import { ChoiceCard, FormError, FormStep, SubmitButton } from "@/components/admin/ui/FormKit";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createFaq, updateFaq, type FaqActionState } from "@/lib/actions/faq";
import { useFormSubmit } from "@/lib/use-form-submit";

export function FaqDialog({
  faq,
  trigger,
  triggerClassName,
}: {
  faq?: FaqEntry;
  trigger: React.ReactNode;
  triggerClassName?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const action = faq ? updateFaq.bind(null, faq.id) : createFaq;
  const [state, formAction, pending] = useActionState<FaqActionState, FormData>(action, undefined);
  const { formProps, fieldErrors } = useFormSubmit(state, formAction);
  const err = fieldErrors;

  useEffect(() => {
    if (open && state && !state.error) {
      setOpen(false);
      router.push(`${pathname}?saved=${faq ? "update" : "create"}`);
    }
  }, [state, open, router, pathname, faq]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={triggerClassName}>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{faq ? "Editar pergunta" : "Nova pergunta"}</DialogTitle>
          <DialogDescription className="text-[15px] text-soft">
            Uma pergunta que o tira-dúvidas do site sabe responder sozinho.
          </DialogDescription>
        </DialogHeader>
        <form {...formProps} className="flex flex-col gap-8 pt-2">
          <FormError message={state?.error} />

          <FormStep n={1} title="O que as pessoas perguntam?">
            <FormField label="Pergunta" htmlFor="question" error={err?.question}>
              <input
                id="question"
                name="question"
                placeholder="ex.: O que é o GFC?"
                defaultValue={faq?.question}
                className={fieldInputClass(!!err?.question)}
                required
              />
            </FormField>
            <FormField label="Palavras-chave" htmlFor="keywords" error={err?.keywords}>
              <textarea
                id="keywords"
                name="keywords"
                rows={2}
                placeholder="gfc, grupo familiar, célula, pequeno grupo"
                defaultValue={faq?.keywords.join(", ")}
                className={fieldInputClass(!!err?.keywords) + " h-auto py-3"}
                required
              />
              <p className="text-sm text-soft">
                Separe por vírgula. Pense em como as pessoas perguntam. Acento e maiúscula não importam, e frases
                (“grupo familiar”) pesam mais que palavras soltas.
              </p>
            </FormField>
          </FormStep>

          <FormStep n={2} title="O que o bot responde?">
            <FormField label="Resposta" htmlFor="answer" error={err?.answer}>
              <textarea
                id="answer"
                name="answer"
                rows={6}
                defaultValue={faq?.answer}
                className={fieldInputClass(!!err?.answer) + " h-auto py-3"}
                required
              />
              <p className="text-sm text-soft">
                Dá pra usar {"{cultos}"}, {"{endereco}"}, {"{whatsapp}"}, {"{pix}"} e {"{instagram}"}: o bot troca
                pelo que está cadastrado em Cultos e Aparência.
              </p>
            </FormField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Botão: texto (opcional)" htmlFor="linkLabel" error={err?.linkLabel}>
                <input
                  id="linkLabel"
                  name="linkLabel"
                  placeholder="ex.: Ver agenda"
                  defaultValue={faq?.linkLabel ?? ""}
                  className={fieldInputClass(!!err?.linkLabel)}
                />
              </FormField>
              <FormField label="Botão: link (opcional)" htmlFor="linkUrl" error={err?.linkUrl}>
                <input
                  id="linkUrl"
                  name="linkUrl"
                  placeholder="/agenda ou https://…"
                  defaultValue={faq?.linkUrl ?? ""}
                  className={fieldInputClass(!!err?.linkUrl)}
                />
              </FormField>
            </div>
            <ChoiceCard
              icon={MessageCircle}
              name="showWhatsapp"
              title="Mostrar botão do WhatsApp da igreja"
              hint="Embaixo da resposta, pra pessoa falar com alguém."
              defaultChecked={faq?.showWhatsapp ?? false}
            />
          </FormStep>

          <FormStep n={3} title="Onde aparece">
            <ChoiceCard
              icon={Power}
              name="active"
              title="Ativa"
              hint="Desmarque pra tirar do bot sem apagar."
              defaultChecked={faq?.active ?? true}
            />
            <ChoiceCard
              icon={Star}
              name="isFeatured"
              title="Destacar em “Perguntas frequentes”"
              hint="Aparece como botão quando a pessoa abre o tira-dúvidas."
              defaultChecked={faq?.isFeatured ?? false}
            />
            <FormField label="Posição na lista" htmlFor="sortOrder">
              <input
                id="sortOrder"
                name="sortOrder"
                type="number"
                defaultValue={faq?.sortOrder ?? 0}
                className={fieldInputClass() + " w-32"}
              />
              <p className="text-sm text-soft">Número menor aparece primeiro.</p>
            </FormField>
          </FormStep>

          <DialogFooter>
            <SubmitButton pending={pending}>{faq ? "Salvar pergunta" : "Criar pergunta"}</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
