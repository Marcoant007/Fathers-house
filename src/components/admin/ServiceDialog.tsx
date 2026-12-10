"use client";

import { useActionState, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Service } from "@/generated/prisma/client";
import { FormField, fieldInputClass } from "@/components/admin/FormField";
import { ChoicePill, FormError, FormStep, SubmitButton } from "@/components/admin/ui/FormKit";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createService, updateService, type ServiceActionState } from "@/lib/actions/services";
import { useFormSubmit } from "@/lib/use-form-submit";

const WEEKDAYS = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

function toHHMM(date: Date | undefined) {
  if (!date) return "18:00";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
}

export function ServiceDialog({
  service,
  trigger,
  triggerClassName,
}: {
  service?: Service;
  trigger: React.ReactNode;
  triggerClassName?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const serverAction = service ? updateService.bind(null, service.id) : createService;
  // Fecha e mostra o "salvo" direto no fim do envio (sem useEffect).
  const action = async (prev: ServiceActionState, formData: FormData) => {
    const result = await serverAction(prev, formData);
    if (result && !result.error) {
      setOpen(false);
      router.push(`${pathname}?saved=${service ? "update" : "create"}`);
    }
    return result;
  };
  const [state, formAction, pending] = useActionState<ServiceActionState, FormData>(action, undefined);
  const { formProps, fieldErrors } = useFormSubmit(state, formAction);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={triggerClassName}>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{service ? "Editar culto" : "Novo culto"}</DialogTitle>
          <DialogDescription className="text-[15px] text-soft">
            Um culto que acontece toda semana. Ele aparece na Agenda do site e na escala.
          </DialogDescription>
        </DialogHeader>
        <form {...formProps} className="flex flex-col gap-8 pt-2">
          <FormError message={state?.error} />

          <FormStep n={1} title="Qual culto?">
            <FormField label="Nome" htmlFor="name" error={fieldErrors?.name}>
              <input
                id="name"
                name="name"
                placeholder="ex.: Culto da Família"
                defaultValue={service?.name}
                className={fieldInputClass(!!fieldErrors?.name)}
                required
              />
            </FormField>
          </FormStep>

          <FormStep n={2} title="Quando acontece?">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-extrabold">Dia da semana</legend>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((day, index) => (
                  <ChoicePill
                    key={day}
                    type="radio"
                    name="weekday"
                    value={String(index)}
                    defaultChecked={(service?.weekday ?? 0) === index}
                  >
                    {day.replace("-feira", "")}
                  </ChoicePill>
                ))}
              </div>
            </fieldset>
            <FormField label="Horário" htmlFor="time" error={fieldErrors?.time}>
              <input
                id="time"
                name="time"
                type="time"
                defaultValue={toHHMM(service?.startsAt)}
                className={fieldInputClass(!!fieldErrors?.time) + " w-40"}
                required
              />
              <p className="text-sm text-soft">
                Mais de um horário no mesmo dia (ex.: domingo 9h30 e 18h)? Cadastre um por horário com o mesmo nome: o
                site junta os dois.
              </p>
            </FormField>
          </FormStep>

          <FormStep n={3} title="Detalhes" optional>
            <FormField label="Descrição" htmlFor="description" error={fieldErrors?.description}>
              <textarea
                id="description"
                name="description"
                rows={4}
                maxLength={500}
                placeholder="ex.: No meio da semana, uma pausa pra recarregar…"
                defaultValue={service?.description ?? ""}
                className={fieldInputClass(!!fieldErrors?.description) + " h-auto py-3"}
              />
              <p className="text-sm text-soft">Aparece na Agenda do site, em “Toda semana”.</p>
            </FormField>
            <FormField label="Posição na lista" htmlFor="sortOrder">
              <input
                id="sortOrder"
                name="sortOrder"
                type="number"
                defaultValue={service?.sortOrder ?? 0}
                className={fieldInputClass() + " w-32"}
              />
              <p className="text-sm text-soft">Número menor aparece primeiro.</p>
            </FormField>
          </FormStep>

          <DialogFooter>
            <SubmitButton pending={pending}>{service ? "Salvar culto" : "Criar culto"}</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
