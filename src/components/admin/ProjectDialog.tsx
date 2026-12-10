"use client";

import { useActionState, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { GivingProject } from "@/generated/prisma/client";
import { Eye } from "lucide-react";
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
import {
  createGivingProject,
  updateGivingProject,
  type GivingProjectActionState,
} from "@/lib/actions/giving-projects";
import { useFormSubmit } from "@/lib/use-form-submit";

export function ProjectDialog({
  project,
  trigger,
  triggerClassName,
}: {
  project?: GivingProject;
  trigger: React.ReactNode;
  triggerClassName?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [image, setImage] = useState<string | null>(project?.imagePath ?? null);

  const serverAction = project ? updateGivingProject.bind(null, project.id) : createGivingProject;
  // Fecha e mostra o "salvo" direto no fim do envio (sem useEffect).
  const action = async (prev: GivingProjectActionState, formData: FormData) => {
    const result = await serverAction(prev, formData);
    if (result?.ok) {
      setOpen(false);
      router.push(`${pathname}?saved=${project ? "update" : "create"}`);
    }
    return result;
  };
  const [state, formAction, pending] = useActionState<GivingProjectActionState, FormData>(action, undefined);
  const { formProps, fieldErrors } = useFormSubmit(state, formAction);

  function onOpenChange(next: boolean) {
    // Reabriu: começa da foto salva (descarta troca de foto que foi cancelada).
    if (next) setImage(project?.imagePath ?? null);
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger className={triggerClassName}>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{project ? "Editar projeto" : "Novo projeto"}</DialogTitle>
          <DialogDescription className="text-[15px] text-soft">
            Aparece no carrossel de projetos do site (página inicial e Contribua).
          </DialogDescription>
        </DialogHeader>
        <form {...formProps} className="flex flex-col gap-8 pt-2">
          <FormError message={state?.error} />

          <FormStep n={1} title="Foto do projeto" hint="Foto deitada (horizontal) fica melhor: no site ela aparece larga, com o nome embaixo.">
            <FormField label="Foto" error={fieldErrors?.imagePath}>
              <ImageDrop value={image} name="imagePath" pathPrefix="projetos" onChange={setImage} />
            </FormField>
          </FormStep>

          <FormStep n={2} title="Sobre o projeto">
            <FormField label="Nome do projeto" htmlFor="title" error={fieldErrors?.title}>
              <input
                id="title"
                name="title"
                placeholder="ex.: Espaço Gerações"
                defaultValue={project?.title}
                maxLength={80}
                className={fieldInputClass(!!fieldErrors?.title)}
                required
              />
            </FormField>
            <FormField label="Texto (opcional)" htmlFor="description" error={fieldErrors?.description}>
              <textarea
                id="description"
                name="description"
                rows={3}
                maxLength={400}
                placeholder="ex.: Um prédio só para as próximas gerações: Kids, Pré-teens e Jovens."
                defaultValue={project?.description ?? ""}
                className={fieldInputClass(!!fieldErrors?.description) + " h-auto py-3"}
              />
              <p className="text-sm text-soft">Uma ou duas frases. Aparece embaixo da foto.</p>
            </FormField>
          </FormStep>

          <FormStep n={3} title="Publicar">
            <ChoiceCard
              icon={Eye}
              name="visible"
              title="Mostrar no site"
              hint="Desmarque pra tirar do carrossel sem apagar."
              defaultChecked={project?.visible ?? true}
            />
          </FormStep>

          <DialogFooter>
            <SubmitButton pending={pending}>{project ? "Salvar projeto" : "Criar projeto"}</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
