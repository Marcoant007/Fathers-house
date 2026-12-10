"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { XIcon } from "lucide-react"

function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className
      )}
      {...props}
    />
  )
}

/**
 * "side" (padrão): painel na lateral direita, altura toda, título fixo no topo,
 * rolagem no meio e o rodapé (botão de salvar) sempre visível embaixo.
 * "center": caixinha no meio da tela, pra confirmações curtas.
 */
function DialogContent({
  className,
  children,
  showCloseButton = true,
  variant = "side",
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean
  variant?: "side" | "center"
}) {
  const closeButton = showCloseButton ? (
    <DialogPrimitive.Close
      data-slot="dialog-close"
      render={
        <Button
          variant="ghost"
          className={variant === "side" ? "absolute top-4 right-4 z-20" : "absolute top-2 right-2"}
          size={variant === "side" ? "icon" : "icon-sm"}
        />
      }
    >
      <XIcon />
      <span className="sr-only">Fechar</span>
    </DialogPrimitive.Close>
  ) : null

  if (variant === "center") {
    return (
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Popup
          data-slot="dialog-content"
          data-variant="center"
          className={cn(
            "group/dialog fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 outline-none sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
          {...props}
        >
          {children}
          {closeButton}
        </DialogPrimitive.Popup>
      </DialogPortal>
    )
  }

  return (
    <DialogPortal>
      <DialogOverlay className="bg-black/30" />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        data-variant="side"
        className={cn(
          "group/dialog fixed inset-y-0 right-0 z-50 flex h-dvh w-full flex-col bg-popover text-sm text-popover-foreground shadow-2xl outline-none transition-transform duration-200 ease-out data-starting-style:translate-x-full data-ending-style:translate-x-full sm:max-w-lg sm:rounded-l-2xl",
          className
        )}
        {...props}
      >
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-6 pb-6 has-[[data-slot=dialog-footer]]:pb-0 [&>form]:flex-1">
          {children}
        </div>
        {closeButton}
      </DialogPrimitive.Popup>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        "flex flex-col gap-2 group-data-[variant=side]/dialog:sticky group-data-[variant=side]/dialog:top-0 group-data-[variant=side]/dialog:z-10 group-data-[variant=side]/dialog:-mx-6 group-data-[variant=side]/dialog:border-b group-data-[variant=side]/dialog:border-line group-data-[variant=side]/dialog:bg-popover group-data-[variant=side]/dialog:px-6 group-data-[variant=side]/dialog:pt-5 group-data-[variant=side]/dialog:pb-4 group-data-[variant=side]/dialog:pr-16",
        className
      )}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end",
        // No painel lateral: grudado embaixo, sempre visível.
        "group-data-[variant=side]/dialog:sticky group-data-[variant=side]/dialog:bottom-0 group-data-[variant=side]/dialog:z-10 group-data-[variant=side]/dialog:-mx-6 group-data-[variant=side]/dialog:mb-0 group-data-[variant=side]/dialog:mt-auto group-data-[variant=side]/dialog:rounded-none group-data-[variant=side]/dialog:border-line group-data-[variant=side]/dialog:bg-popover group-data-[variant=side]/dialog:px-6 group-data-[variant=side]/dialog:py-4",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          Fechar
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        "text-base leading-none font-medium group-data-[variant=side]/dialog:text-xl group-data-[variant=side]/dialog:leading-tight group-data-[variant=side]/dialog:font-extrabold",
        className
      )}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
