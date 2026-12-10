"use client";

import { useActionState, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { LiveStream } from "@/generated/prisma/client";
import { Check, Eye } from "lucide-react";
import { cn } from "cn";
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
import { createLiveStream, updateLiveStream, type LiveActionState } from "@/lib/actions/live";
import { toSaoPauloInput } from "@/lib/datetime";
import type { ServiceSlot } from "@/lib/live-rules";
import { useFormSubmit } from "@/lib/use-form-submit";

export function LiveDialog({
  live,
  slots = [],
  trigger,
  triggerClassName,
}: {
  live?: LiveStream;
  /** Atalhos "preencher com um culto" (só no cadastro novo). */
  slots?: ServiceSlot[];
  trigger: React.ReactNode;
  triggerClassName?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const startsAtRef = useRef<HTMLInputElement>(null);
  const [pickedSlot, setPickedSlot] = useState<string | null>(null);

  const serverAction = live ? updateLiveStream.bind(null, live.id) : createLiveStream;
  // Fecha e mostra o "salvo" direto no fim do envio (sem useEffect).
  const action = async (prev: LiveActionState, formData: FormData) => {
    const result = await serverAction(prev, formData);
    if (result?.ok) {
      setOpen(false);
      router.push(`${pathname}?saved=${live ? "update" : "create"}`);
    }
    return result;
  };
  const [state, formAction, pending] = useActionState<LiveActionState, FormData>(action, undefined);
  const { formProps, fieldErrors } = useFormSubmit(state, formAction);

  function fillFromSlot(slot: ServiceSlot) {
    if (titleRef.current) titleRef.current.value = slot.title;
    if (startsAtRef.current) startsAtRef.current.value = slot.startsAtInput;
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setPickedSlot(null);
      }}
    >
      <DialogTrigger className={triggerClassName}>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{live ? "Editar transmissão" : "Nova transmissão"}</DialogTitle>
          <DialogDescription className="text-[15px] text-soft">
            A live aparece na página inicial do site, com o vídeo do YouTube.
          </DialogDescription>
        </DialogHeader>
        <form {...formProps} className="flex flex-col gap-8 pt-2">
          <FormError message={state?.error} />

          <FormStep n={1} title="Qual culto?">
            {!live && slots.length > 0 ? (
              <div className="flex flex-col gap-2 rounded-2xl bg-sand p-4">
                <p className="text-sm font-extrabold">Atalho: é de um destes cultos?</p>
                <p className="text-sm text-soft">Toque pra preencher o nome e a data. Depois é só colar os links.</p>
                <div className="flex flex-wrap gap-2">
                  {slots.map((slot) => {
                    const key = slot.startsAtInput + slot.title;
                    const picked = pickedSlot === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={picked}
                        onClick={() => {
                          setPickedSlot(key);
                          fillFromSlot(slot);
                        }}
                        className={cn(
                          "inline-flex min-h-11 items-center gap-2 rounded-full border-2 px-4 text-sm font-bold",
                          picked ? "border-ink bg-ink text-paper" : "border-line bg-card hover:border-ink"
                        )}
                      >
                        {picked ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : null}
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
            <FormField label="Nome da transmissão" htmlFor="title" error={fieldErrors?.title}>
              <input
                ref={titleRef}
                id="title"
                name="title"
                placeholder="ex.: Culto da Família"
                defaultValue={live?.title}
                className={fieldInputClass(!!fieldErrors?.title)}
                required
              />
            </FormField>
            <FormField label="Data e hora (Brasília)" htmlFor="startsAt" error={fieldErrors?.startsAt}>
              <input
                ref={startsAtRef}
                id="startsAt"
                name="startsAt"
                type="datetime-local"
                defaultValue={toSaoPauloInput(live?.startsAt)}
                className={fieldInputClass(!!fieldErrors?.startsAt)}
                required
              />
            </FormField>
          </FormStep>

          <FormStep n={2} title="Onde assistir" hint="Dá pra cadastrar antes do culto: quando a live é agendada no YouTube, o link já existe.">
            <FormField label="Link do YouTube" htmlFor="youtubeUrl" error={fieldErrors?.youtubeUrl}>
              <input
                id="youtubeUrl"
                name="youtubeUrl"
                type="url"
                placeholder="https://youtube.com/live/…"
                defaultValue={live?.youtubeUrl ?? ""}
                className={fieldInputClass(!!fieldErrors?.youtubeUrl)}
              />
            </FormField>
            <FormField label="Link do Spotify (opcional)" htmlFor="spotifyUrl" error={fieldErrors?.spotifyUrl}>
              <input
                id="spotifyUrl"
                name="spotifyUrl"
                type="url"
                placeholder="https://open.spotify.com/episode/…"
                defaultValue={live?.spotifyUrl ?? ""}
                className={fieldInputClass(!!fieldErrors?.spotifyUrl)}
              />
              <p className="text-sm text-soft">O episódio do culto no Spotify, se a igreja publicar o áudio.</p>
            </FormField>
          </FormStep>

          <FormStep n={3} title="Detalhes">
            <FormField label="Tema ou pregador (opcional)" htmlFor="description" error={fieldErrors?.description}>
              <input
                id="description"
                name="description"
                placeholder="ex.: Pr. Fulano · Série Alicerce, parte 3"
                defaultValue={live?.description ?? ""}
                className={fieldInputClass(!!fieldErrors?.description)}
              />
            </FormField>
            <ChoiceCard
              icon={Eye}
              name="visible"
              title="Mostrar no site"
              hint="Desmarque pra guardar só aqui no painel."
              defaultChecked={live?.visible ?? true}
            />
          </FormStep>

          <DialogFooter>
            <SubmitButton pending={pending}>{live ? "Salvar transmissão" : "Criar transmissão"}</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
