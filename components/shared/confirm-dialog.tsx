"use client"

import { AlertTriangle, CircleHelp } from "lucide-react"
import { AppDialog } from "@/components/shared/app-dialog"
import { Button } from "@/components/ui/button"
import { usePendingAction } from "@/hooks/use-pending-action"

type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: React.ReactNode
  confirmLabel?: string
  tone?: "primary" | "danger"
  loading?: boolean
  onConfirm: () => unknown
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirmar",
  tone = "danger",
  loading = false,
  onConfirm,
}: ConfirmDialogProps) {
  const { pending, run } = usePendingAction()
  const busy = loading || pending

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      icon={tone === "danger" ? AlertTriangle : CircleHelp}
      tone={tone}
      busy={busy}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={busy}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant={tone === "danger" ? "destructive" : "default"}
            onClick={() => void run(onConfirm)}
            disabled={busy}
          >
            {busy ? "Aguarde..." : confirmLabel}
          </Button>
        </>
      }
    />
  )
}
