"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

const SIZE = { sm: "sm:max-w-sm", md: "sm:max-w-md", lg: "sm:max-w-lg" } as const

export type AppDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: React.ReactNode
  icon?: React.ElementType
  tone?: "primary" | "danger"
  size?: keyof typeof SIZE
  /** Bloqueia o fechamento durante uma operação. */
  busy?: boolean
  footer?: React.ReactNode
  children?: React.ReactNode
}

/**
 * Casca única dos popups: cabeçalho e rodapé fixos, corpo rolável.
 * No celular vira painel inferior. Usar via `FormDialog` ou `ConfirmDialog`
 * sempre que couber.
 */
export function AppDialog({
  open,
  onOpenChange,
  title,
  description,
  icon: Icon,
  tone = "primary",
  size = "md",
  busy = false,
  footer,
  children,
}: AppDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent
        className={cn("flex flex-col gap-0 overflow-hidden p-0", SIZE[size])}
        {...(description ? {} : { "aria-describedby": undefined })}
      >
        <DialogHeader className="flex-row items-start gap-3 px-5 pb-4 pr-14 pt-5 sm:px-6">
          {Icon && (
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-xl",
                tone === "danger"
                  ? "bg-destructive/10 text-destructive"
                  : "bg-primary/10 text-primary",
              )}
            >
              <Icon className="size-5" aria-hidden />
            </span>
          )}
          <div className="min-w-0 space-y-1.5 self-center text-left">
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </div>
        </DialogHeader>
        {children && (
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-1 sm:px-6">{children}</div>
        )}
        {footer && (
          <DialogFooter className="border-t bg-muted/40 px-5 py-4 sm:px-6">{footer}</DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}
