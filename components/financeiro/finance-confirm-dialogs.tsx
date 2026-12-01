"use client"

import { CalendarPlus } from "lucide-react"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { FormDialog } from "@/components/shared/form-dialog"
import { FormField } from "@/components/shared/form-field"
import { Input } from "@/components/ui/input"
import { formatBRL } from "@/lib/format/currency"
import type { FinanceEntry, FixedExpense } from "@/types"

interface LaunchDialogProps {
  open: boolean
  item?: FixedExpense
  date: string
  onDateChange: (d: string) => void
  onClose: () => void
  onConfirm: () => unknown
}

export function LaunchFixedDialog({
  open,
  item,
  date,
  onDateChange,
  onClose,
  onConfirm,
}: LaunchDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      icon={CalendarPlus}
      title="Lançar despesa"
      description={
        <>
          Cria um lançamento pendente de <strong>{formatBRL(item?.valor ?? 0)}</strong> para{" "}
          <strong>{item?.nome}</strong>.
        </>
      }
      submitLabel="Confirmar lançamento"
      submittingLabel="Lançando..."
      onSubmit={onConfirm}
    >
      <FormField label="Data de vencimento" htmlFor="launch-due-date">
        <Input
          id="launch-due-date"
          type="date"
          value={date}
          onChange={(e) => onDateChange(e.target.value)}
        />
      </FormField>
    </FormDialog>
  )
}

interface DeleteFixedDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => unknown
}

export function DeleteFixedDialog({ open, onClose, onConfirm }: DeleteFixedDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title="Remover gasto fixo"
      description="Esta ação não pode ser desfeita. O gasto fixo será removido permanentemente."
      confirmLabel="Remover"
      onConfirm={onConfirm}
    />
  )
}

interface DeleteEntryDialogProps {
  entry: FinanceEntry | null
  onClose: () => void
  onConfirm: () => unknown
}

export function DeleteEntryDialog({ entry, onClose, onConfirm }: DeleteEntryDialogProps) {
  return (
    <ConfirmDialog
      open={Boolean(entry)}
      onOpenChange={(o) => !o && onClose()}
      title="Excluir lançamento"
      description={
        <>
          {entry && (
            <>
              Remover permanentemente{" "}
              <strong>
                {entry.tipo === "receita" ? "receita" : "despesa"} de {formatBRL(entry.valor)}
              </strong>
              {entry.descricao ? ` (${entry.descricao})` : ""}?{" "}
            </>
          )}
          Esta ação não pode ser desfeita.
        </>
      }
      confirmLabel="Excluir"
      onConfirm={onConfirm}
    />
  )
}
