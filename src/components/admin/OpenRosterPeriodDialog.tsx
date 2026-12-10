"use client";

import { useActionState, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarPlus } from "lucide-react";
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
import { createRosterPeriod, type RosterPeriodActionState } from "@/lib/actions/roster-periods";
import { monthLabel, suggestedDeadline } from "@/lib/roster-period";
import { useFormSubmit } from "@/lib/use-form-submit";

/** Admin abre a escala de um mês: gera os cultos do mês e o link público. */
export function OpenRosterPeriodDialog({ months, triggerClassName }: { months: string[]; triggerClassName?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={triggerClassName} disabled={months.length === 0}>
        <CalendarPlus size={18} strokeWidth={2} aria-hidden="true" /> Abrir escala de um mês
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Abrir escala do mês</DialogTitle>
          <DialogDescription className="text-[15px] text-soft">
            O painel monta a lista de cultos do mês a partir de <b className="text-ink">Cultos</b> e cria um link pra
            você mandar nos grupos. Cada voluntário digita o WhatsApp e marca quando pode servir.
          </DialogDescription>
        </DialogHeader>
        <OpenForm months={months} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function OpenForm({ months, onDone }: { months: string[]; onDone: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const [month, setMonth] = useState(months[0] ?? "");
  const [deadline, setDeadline] = useState(months[0] ? suggestedDeadline(months[0]) : "");

  const action = async (prev: RosterPeriodActionState, formData: FormData) => {
    const result = await createRosterPeriod(prev, formData);
    if (result?.ok && result.month) {
      toast.success(`Escala de ${monthLabel(result.month)} aberta!`);
      onDone();
      router.push(`${pathname}?mes=${result.month}`);
    }
    return result;
  };
  const [state, formAction, pending] = useActionState<RosterPeriodActionState, FormData>(action, undefined);
  const { formProps, fieldErrors } = useFormSubmit(state, formAction);

  return (
    <form {...formProps} className="flex flex-col gap-8 pt-2">
      <FormError message={state?.error} />

      <FormStep n={1} title="Qual mês?">
        <fieldset className="flex flex-col gap-2">
          <legend className="sr-only">Mês</legend>
          <div className="flex flex-wrap gap-2">
            {months.map((m) => (
              <ChoicePill
                key={m}
                type="radio"
                name="month"
                value={m}
                checked={month === m}
                onChange={() => {
                  setMonth(m);
                  setDeadline(suggestedDeadline(m));
                }}
              >
                {monthLabel(m).replace(/^./, (c) => c.toUpperCase())}
              </ChoicePill>
            ))}
          </div>
          {fieldErrors?.month ? <p className="text-sm font-bold text-danger">{fieldErrors.month}</p> : null}
        </fieldset>
      </FormStep>

      <FormStep n={2} title="Até quando os voluntários respondem?" hint="Até as 23h59 desse dia. Depois dá pra mudar o prazo.">
        <FormField label="Prazo pra responder" htmlFor="deadline" error={fieldErrors?.deadline}>
          <input
            id="deadline"
            name="deadline"
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className={fieldInputClass(!!fieldErrors?.deadline) + " w-48"}
            required
          />
        </FormField>
      </FormStep>

      <DialogFooter>
        <SubmitButton pending={pending} disabled={!month} icon={CalendarPlus} pendingLabel="Abrindo…">
          Abrir escala
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}
