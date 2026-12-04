"use client"

import { KeyRound } from "lucide-react"
import { toast } from "sonner"
import { AppDialog } from "@/components/shared/app-dialog"
import { FormField } from "@/components/shared/form-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type Props = {
  open: boolean
  cpf: string
  email: string
  password: string
  onClose: () => void
  /** create = nova conta; reset = senha redefinida pelo admin */
  mode?: "create" | "reset"
}

function CopyField({
  id,
  label,
  value,
  copied,
}: {
  id: string
  label: string
  value: string
  copied: string
}) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(copied)
    } catch {
      toast.error("Não foi possível copiar")
    }
  }

  return (
    <FormField label={label} htmlFor={id}>
      <div className="flex items-center gap-2">
        <Input id={id} readOnly value={value} />
        <Button type="button" variant="outline" onClick={() => void copy()}>
          Copiar
        </Button>
      </div>
    </FormField>
  )
}

export function ProvisionalPasswordDialog({
  open,
  cpf,
  email,
  password,
  onClose,
  mode = "create",
}: Props) {
  const isReset = mode === "reset"
  return (
    <AppDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      icon={KeyRound}
      title={isReset ? "Senha provisória gerada" : "Conta de acesso criada"}
      description={
        isReset
          ? "Repasse a nova senha provisória ao motorista. A senha não será exibida novamente. No próximo login ele usará o CPF e esta senha."
          : "Repasse CPF, e-mail e senha provisória ao motorista. A senha não será exibida novamente. No login, o motorista usa o CPF (não o e-mail) e a senha provisória."
      }
      footer={<Button onClick={onClose}>Entendi</Button>}
    >
      <div className="space-y-4">
        <CopyField id="prov-cpf" label="CPF para login" value={cpf} copied="CPF copiado!" />
        <CopyField
          id="prov-email"
          label="E-mail (cadastro / recuperação)"
          value={email}
          copied="E-mail copiado!"
        />
        <CopyField
          id="prov-senha"
          label="Senha provisória"
          value={password}
          copied="Senha copiada!"
        />
      </div>
    </AppDialog>
  )
}
