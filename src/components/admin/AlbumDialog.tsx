"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import type { Album, Event } from "@/generated/prisma/client";
import { FormField, fieldInputClass } from "@/components/admin/FormField";
import { FormError, FormStep, SubmitButton } from "@/components/admin/ui/FormKit";
import { ImageDrop } from "@/components/admin/ImageDrop";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createAlbum, updateAlbum, type AlbumActionState } from "@/lib/actions/albums";
import { useFormSubmit } from "@/lib/use-form-submit";

function toDateInput(date: Date | null | undefined) {
  if (!date) return "";
  return date.toISOString().slice(0, 10);
}

export function AlbumDialog({
  album,
  events,
  trigger,
  triggerClassName,
}: {
  album?: Album;
  events: Event[];
  trigger?: React.ReactNode;
  triggerClassName?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(album?.title ?? "");
  const [coverPath, setCoverPath] = useState<string | null>(album?.coverPath ?? null);
  const [created, setCreated] = useState<{ id: string; title: string } | null>(null);
  const action = album ? updateAlbum.bind(null, album.id) : createAlbum;
  const [state, formAction, pending] = useActionState<AlbumActionState, FormData>(action, undefined);
  const { formProps, fieldErrors } = useFormSubmit(state, formAction);

  useEffect(() => {
    if (open && state?.id) {
      if (album) {
        setOpen(false);
      } else {
        setCreated({ id: state.id, title });
      }
      router.refresh();
    }
  }, [state, open, router, title, album]);

  function close() {
    setOpen(false);
    // limpa depois da animação de fechar, pra não trocar o conteúdo à vista
    setTimeout(() => {
      setCreated(null);
      if (!album) {
        setTitle("");
        setCoverPath(null);
      }
    }, 200);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <DialogTrigger className={triggerClassName}>
        {trigger ?? (album ? "Editar" : "Novo álbum")}
      </DialogTrigger>
      <DialogContent>
        {created ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 py-10 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-success/10 text-success">
              <CheckCircle2 size={32} strokeWidth={2} aria-hidden="true" />
            </div>
            <DialogTitle>Álbum criado!</DialogTitle>
            <p className="text-[15px] text-soft">“{created.title}” já está na lista.</p>
            <DialogClose onClick={close} className="rounded-full bg-ink px-6 py-3 text-[15px] font-extrabold text-paper">
              Fechar
            </DialogClose>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{album ? "Editar álbum" : "Novo álbum"}</DialogTitle>
              <DialogDescription className="text-[15px] text-soft">
                Um álbum de fotos na Galeria do site.
              </DialogDescription>
            </DialogHeader>
            <form {...formProps} className="flex flex-col gap-8 pt-2">
              <FormError message={state?.error} />

              <FormStep n={1} title="Nome e capa">
                <FormField label="Título" htmlFor="title" error={fieldErrors?.title}>
                  <input
                    id="title"
                    name="title"
                    placeholder="ex.: Batismo de dezembro"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className={fieldInputClass(!!fieldErrors?.title)}
                    required
                  />
                </FormField>
                <FormField label="Capa (opcional)">
                  <ImageDrop value={coverPath} name="coverPath" pathPrefix="galeria" onChange={setCoverPath} />
                  <p className="text-sm text-soft">É a foto do cartão do álbum na Galeria. Sem capa, aparece só um ícone de pasta.</p>
                </FormField>
              </FormStep>

              <FormStep n={2} title="Onde estão as fotos?" hint="As fotos ficam numa pasta do Google Drive. O site mostra tudo o que estiver nela.">
                <div className="rounded-xl bg-sand px-4 py-3 text-sm text-soft">
                  <p className="font-bold text-ink">Como pegar o link:</p>
                  <ol className="mt-1 list-decimal pl-4">
                    <li>No Google Drive, clique com o botão direito na pasta com as fotos</li>
                    <li>
                      Compartilhar → Acesso geral → mude para <b>&quot;Qualquer pessoa com o link&quot;</b>
                    </li>
                    <li>Copiar link e colar aqui embaixo</li>
                  </ol>
                </div>
                <FormField label="Link da pasta do Google Drive" htmlFor="driveUrl" error={fieldErrors?.driveUrl}>
                  <input
                    id="driveUrl"
                    name="driveUrl"
                    type="url"
                    placeholder="https://drive.google.com/drive/folders/..."
                    defaultValue={album?.driveUrl ?? ""}
                    className={fieldInputClass(!!fieldErrors?.driveUrl)}
                    required
                  />
                </FormField>
              </FormStep>

              <FormStep n={3} title="De quando é?" optional>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="Evento" htmlFor="eventId">
                    <select id="eventId" name="eventId" defaultValue={album?.eventId ?? ""} className={fieldInputClass()}>
                      <option value="">Nenhum</option>
                      {events.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.title}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <FormField label="Data" htmlFor="takenOn">
                    <input
                      id="takenOn"
                      name="takenOn"
                      type="date"
                      defaultValue={toDateInput(album?.takenOn)}
                      className={fieldInputClass()}
                    />
                  </FormField>
                </div>
              </FormStep>

              <DialogFooter>
                <SubmitButton pending={pending}>{album ? "Salvar álbum" : "Criar álbum"}</SubmitButton>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
