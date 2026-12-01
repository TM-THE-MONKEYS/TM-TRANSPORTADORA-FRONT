"use client"

import { useState } from "react"
import { Fuel } from "lucide-react"
import { toast } from "sonner"
import { FormDialog } from "@/components/shared/form-dialog"
import { FormField } from "@/components/shared/form-field"
import { Input } from "@/components/ui/input"
import { updateFuelRefill, type FuelRefill } from "@/lib/api/services/fuel"
import { isoToDateInput } from "@/lib/format/dates"
import {
  formatKmInput,
  formatLitersInput,
  formatMoneyInput,
  kmToInput,
  litersToInput,
  moneyToInput,
  parseKmInput,
  parseLitersInput,
  parseMoneyInput,
} from "@/lib/format/numbers"

type FuelEditDialogProps = {
  refill: FuelRefill
  onClose: () => void
  onSaved: () => Promise<unknown>
}

/** Montar com `key={refill.id}`: o estado inicial vem do abastecimento. */
export function FuelEditDialog({ refill, onClose, onSaved }: FuelEditDialogProps) {
  const [form, setForm] = useState(() => ({
    valor: moneyToInput(refill.valor_total),
    litros: litersToInput(refill.litros),
    posto: refill.posto ?? "",
    km: kmToInput(refill.km_atual),
    data: isoToDateInput(refill.created_at),
  }))
  const [initial] = useState(form)
  const update = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  async function handleSave() {
    // Campo não editado mantém o valor original: a máscara arredonda os litros.
    const valor_total =
      form.valor === initial.valor ? refill.valor_total : parseMoneyInput(form.valor)
    const litros = form.litros === initial.litros ? refill.litros : parseLitersInput(form.litros)
    const km = form.km === initial.km ? (refill.km_atual ?? 0) : parseKmInput(form.km)
    if (valor_total <= 0 || litros <= 0) {
      toast.error("Informe valor e litros válidos")
      return
    }
    try {
      await updateFuelRefill(refill.id, {
        valor_total,
        litros,
        posto: form.posto.trim() || undefined,
        observacoes: form.posto.trim() || undefined,
        km_atual: km > 0 ? km : undefined,
        data_abastecimento: form.data !== initial.data ? form.data || undefined : undefined,
      })
      toast.success("Abastecimento atualizado")
      onClose()
      await onSaved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar")
    }
  }

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      icon={Fuel}
      title="Editar abastecimento"
      description="Ajuste valor, litros, posto, data ou quilometragem."
      onSubmit={handleSave}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Valor (R$)" htmlFor="edit-fuel-valor" required>
          <Input
            id="edit-fuel-valor"
            inputMode="numeric"
            value={form.valor}
            onChange={(e) => update({ valor: formatMoneyInput(e.target.value) })}
          />
        </FormField>
        <FormField label="Litros" htmlFor="edit-fuel-litros" required>
          <Input
            id="edit-fuel-litros"
            inputMode="decimal"
            value={form.litros}
            onChange={(e) => update({ litros: formatLitersInput(e.target.value) })}
          />
        </FormField>
        <FormField label="Quilometragem" htmlFor="edit-fuel-km">
          <Input
            id="edit-fuel-km"
            inputMode="numeric"
            value={form.km}
            onChange={(e) => update({ km: formatKmInput(e.target.value) })}
          />
        </FormField>
        <FormField label="Data" htmlFor="edit-fuel-date">
          <Input
            id="edit-fuel-date"
            type="date"
            value={form.data}
            onChange={(e) => update({ data: e.target.value })}
          />
        </FormField>
      </div>
      <FormField label="Posto / observação" htmlFor="edit-fuel-posto">
        <Input
          id="edit-fuel-posto"
          value={form.posto}
          onChange={(e) => update({ posto: e.target.value })}
        />
      </FormField>
    </FormDialog>
  )
}
