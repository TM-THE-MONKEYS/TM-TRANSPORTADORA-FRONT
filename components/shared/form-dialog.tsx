"use client"

import { useId } from "react"
import { AppDialog, type AppDialogProps } from "@/components/shared/app-dialog"
import { Button } from "@/components/ui/button"
import { usePendingAction } from "@/hooks/use-pending-action"

type FormDialogProps = Omit<AppDialogProps, "footer" | "busy" | "tone"> & {
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => unknown
  submitLabel?: string
  submittingLabel?: string
  submitDisabled?: boolean
  loading?: boolean
}

export function FormDialog({
  onSubmit,
  submitLabel = "Salvar",
  submittingLabel = "Salvando...",
  submitDisabled = false,
  loading = false,
  children,
  ...dialog
}: FormDialogProps) {
  const formId = useId()
  const { pending, run } = usePendingAction()
  const busy = loading || pending

  return (
    <AppDialog
      {...dialog}
      busy={busy}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => dialog.onOpenChange(false)}
            disabled={busy}
          >
            Cancelar
          </Button>
          <Button type="submit" form={formId} disabled={busy || submitDisabled}>
            {busy ? submittingLabel : submitLabel}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          // Portais propagam o submit pela árvore React até um form externo.
          event.stopPropagation()
          void run(() => onSubmit(event))
        }}
      >
        {children}
      </form>
    </AppDialog>
  )
}
