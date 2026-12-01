"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import useSWR from "swr"
import { toast } from "sonner"
import { CircleDollarSign, Fuel, Gauge, Pencil, Route, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AppCanvas } from "@/components/layout/app-canvas"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { PageHeader } from "@/components/shared/page-header"
import { ListSearchField } from "@/components/shared/list-search-field"
import { CompetenciaNavigator } from "@/components/shared/competencia-navigator"
import { EmptyState } from "@/components/shared/empty-state"
import { useAuth } from "@/components/providers/auth-provider"
import { listDrivers } from "@/lib/api/services/drivers"
import { listFreights } from "@/lib/api/services/freight"
import { listAllFuelRefills, registerFuelRefill, deleteFuelRefill, updateFuelRefill, type FuelRefill } from "@/lib/api/services/fuel"
import { resolveDriverDisplayName } from "@/lib/drivers/display-name"
import { resolveDriverIdForUser } from "@/lib/drivers/resolve-driver"
import { isFreightClosed } from "@/lib/freight/closed-freight"
import {
  canDriverRefuelFreight,
  canRegisterFuelForFreight,
  filterFreightsForFuel,
  isMotoristaRole,
} from "@/lib/fuel/eligibility"
import {
  formatKm,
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
import { useOperationContext } from "@/hooks/use-operation-context"
import { getDriverName, getTruckLabel } from "@/lib/freight/active-trip"
import { formatBRL } from "@/lib/format/currency"
import { formatDateBR, isoToDateInput, isCompetenciaWithinLimit, shiftCompetencia } from "@/lib/format/dates"
import { usePermission } from "@/hooks/use-permission"
import { isAdminRole, PERMISSIONS } from "@/lib/rbac/permissions"
import { FREIGHT_STATUS_LABELS } from "@/lib/freight/status"
import { SEMANTIC } from "@/lib/ui/status-colors"
import { cn } from "@/lib/utils"

function formatDate(dateStr?: string) {
  if (!dateStr) return "—"
  return formatDateBR(dateStr)
}

export function FuelView() {
  const searchParams = useSearchParams()
  const presetFreightId = searchParams.get("freightId") ?? ""
  const allowClosedParam = searchParams.get("allowClosed") === "1"

  const { user } = useAuth()
  const isMotorista = isMotoristaRole(user)
  const isAdmin = isAdminRole(user?.role)
  const allowClosedFuel = allowClosedParam && isAdmin && !isMotorista
  const [freightId, setFreightId] = useState("")
  const [valorDisplay, setValorDisplay] = useState("")
  const [litrosDisplay, setLitrosDisplay] = useState("")
  const [posto, setPosto] = useState("")
  const [kmDisplay, setKmDisplay] = useState("")
  const [saving, setSaving] = useState(false)
  const [fuelSearch, setFuelSearch] = useState("")
  const [editRefill, setEditRefill] = useState<FuelRefill | null>(null)
  const [deleteRefill, setDeleteRefill] = useState<FuelRefill | null>(null)
  const [editValor, setEditValor] = useState("")
  const [editLitros, setEditLitros] = useState("")
  const [editPosto, setEditPosto] = useState("")
  const [editKm, setEditKm] = useState("")
  const [editDate, setEditDate] = useState("")
  const [editSaving, setEditSaving] = useState(false)

  const { trucks } = useOperationContext({ freights: false, drivers: false })

  const now = new Date()
  const [competencia, setCompetencia] = useState({ mes: now.getMonth() + 1, ano: now.getFullYear() })
  function handleCompetenciaShift(delta: number) {
    setCompetencia((c) => {
      const next = shiftCompetencia(c.mes, c.ano, delta)
      if (delta > 0 && !isCompetenciaWithinLimit(next.mes, next.ano)) return c
      return next
    })
  }
  const nextCompetencia = shiftCompetencia(competencia.mes, competencia.ano, 1)
  const canGoForward = isCompetenciaWithinLimit(nextCompetencia.mes, nextCompetencia.ano)

  // Motorista não tem drivers:read — o vínculo vem de user.driver_id (auth/me|login).
  const { data: driversPage } = useSWR(
    isMotorista ? null : "fuel-drivers",
    () => listDrivers(1, 100),
  )

  const canManageFuel = usePermission(PERMISSIONS.freightWrite) || isAdminRole(user?.role)

  const drivers = driversPage?.items ?? []
  const currentDriverId = user ? resolveDriverIdForUser(user, drivers) : null
  const canRegisterFuel = (isMotorista && Boolean(currentDriverId)) || canManageFuel
  /** Escopo motorista: nunca listar fretes/abastecimentos de outros. */
  const scopedDriverId = isMotorista ? currentDriverId : undefined

  const { data: freightsPage } = useSWR(
    ["fuel-freights", scopedDriverId ?? "all"],
    () =>
      listFreights(1, 100, scopedDriverId ? { driverId: scopedDriverId } : undefined),
  )
  const {
    data: refills,
    error: refillsError,
    isLoading: loadingRefills,
    mutate: refreshRefills,
  } = useSWR(
    ["fuel-refills-all", competencia.mes, competencia.ano, scopedDriverId ?? "all"],
    () =>
      listAllFuelRefills(1, 100, competencia, scopedDriverId ? { driverId: scopedDriverId } : undefined),
  )

  const eligibleFreights = useMemo(() => {
    if (!freightsPage?.items) return []
    if (isMotorista && !currentDriverId) return []
    return filterFreightsForFuel(freightsPage.items, {
      driverId: scopedDriverId,
      includeClosed: allowClosedFuel,
    })
  }, [freightsPage?.items, isMotorista, currentDriverId, scopedDriverId, allowClosedFuel])

  const freightMap = useMemo(
    () => new Map((freightsPage?.items ?? []).map((f) => [f.id, f])),
    [freightsPage?.items],
  )

  const visibleRefills = useMemo(() => {
    const all = refills ?? []
    if (!isMotorista) return all
    if (!currentDriverId) return []
    return all.filter((r) => r.driver_id === currentDriverId)
  }, [refills, isMotorista, currentDriverId])

  const searchFilteredRefills = useMemo(() => {
    if (!fuelSearch.trim()) return visibleRefills
    const q = fuelSearch.trim().toLowerCase()
    return visibleRefills.filter((r) => {
      const freight = freightMap.get(r.freight_id)
      return (
        (freight?.code ?? "").toLowerCase().includes(q) ||
        (r.posto ?? "").toLowerCase().includes(q) ||
        (r.cidade ?? "").toLowerCase().includes(q) ||
        resolveDriverDisplayName(r, drivers).toLowerCase().includes(q)
      )
    })
  }, [visibleRefills, fuelSearch, freightMap, drivers])

  const selectedFreight =
    eligibleFreights.find((f) => f.id === freightId) ??
    (allowClosedFuel ? freightMap.get(freightId) : undefined)
  const selectedTruck = useMemo(
    () => trucks.find((t) => t.id === selectedFreight?.truck_id),
    [trucks, selectedFreight?.truck_id],
  )

  useEffect(() => {
    if (presetFreightId && eligibleFreights.some((f) => f.id === presetFreightId)) {
      setFreightId(presetFreightId)
      return
    }
    if (eligibleFreights.length === 1) setFreightId(eligibleFreights[0].id)
  }, [eligibleFreights, presetFreightId])

  useEffect(() => {
    setKmDisplay("")
  }, [freightId])

  // KPI totals
  const totalValue = useMemo(
    () => visibleRefills.reduce((sum, r) => sum + r.valor_total, 0),
    [visibleRefills],
  )
  const totalLiters = useMemo(
    () => visibleRefills.reduce((sum, r) => sum + r.litros, 0),
    [visibleRefills],
  )

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const valor_total = parseMoneyInput(valorDisplay)
    const litros = parseLitersInput(litrosDisplay)

    if (!freightId) { toast.error("Selecione a ordem de frete"); return }
    if (valor_total <= 0) { toast.error("Informe o valor do abastecimento"); return }
    if (litros <= 0) { toast.error("Informe os litros abastecidos"); return }
    if (!selectedFreight) { toast.error("Frete inválido ou indisponível"); return }
    if (!selectedFreight.driver_id) { toast.error("Vincule um motorista ao frete antes de abastecer"); return }

    const adminOverride =
      allowClosedFuel && isFreightClosed(selectedFreight.status)

    if (!adminOverride && !selectedFreight.truck_id) {
      toast.error("Vincule um caminhão ao frete para registrar a quilometragem")
      return
    }

    const km_atual = parseKmInput(kmDisplay)
    if (!adminOverride) {
      if (km_atual <= 0) { toast.error("Informe a quilometragem atual do caminhão"); return }
      if (selectedTruck && km_atual < selectedTruck.mileage_km) {
        toast.error(`A quilometragem não pode ser menor que a da frota (${formatKm(selectedTruck.mileage_km)})`)
        return
      }
    } else if (kmDisplay.trim() && km_atual <= 0) {
      toast.error("Quilometragem inválida")
      return
    }

    let driverIdForRefill: string

    if (isMotorista) {
      if (!currentDriverId) { toast.error("Seu usuário não está vinculado a um cadastro de motorista"); return }
      if (!canDriverRefuelFreight(selectedFreight, currentDriverId)) {
        toast.error("Somente o motorista deste frete pode registrar o abastecimento")
        return
      }
      driverIdForRefill = currentDriverId
    } else if (canManageFuel) {
      if (
        !canRegisterFuelForFreight(selectedFreight, selectedFreight.driver_id, {
          adminOverride,
        })
      ) {
        toast.error("Abastecimento não permitido para este frete")
        return
      }
      driverIdForRefill = selectedFreight.driver_id
    } else {
      toast.error("Sem permissão para registrar abastecimento")
      return
    }

    setSaving(true)
    try {
      await registerFuelRefill({
        freight_id: freightId,
        driver_id: driverIdForRefill,
        litros,
        valor_total,
        km_atual: km_atual > 0 ? km_atual : undefined,
        posto: posto.trim() || undefined,
        observacoes: posto.trim() || undefined,
        admin_override: adminOverride || undefined,
      })
      toast.success("Abastecimento registrado e quilometragem da frota atualizada")
      setValorDisplay("")
      setLitrosDisplay("")
      setPosto("")
      setKmDisplay("")
      await refreshRefills(undefined, { revalidate: true })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao registrar")
    } finally {
      setSaving(false)
    }
  }

  function openEdit(refill: FuelRefill) {
    setEditRefill(refill)
    setEditValor(moneyToInput(refill.valor_total))
    setEditLitros(litersToInput(refill.litros))
    setEditPosto(refill.posto ?? "")
    setEditKm(kmToInput(refill.km_atual))
    setEditDate(isoToDateInput(refill.created_at))
  }

  async function handleEditSave() {
    if (!editRefill) return
    // Campo não editado mantém o valor original: a máscara arredonda litros e km.
    const valor_total =
      editValor === moneyToInput(editRefill.valor_total)
        ? editRefill.valor_total
        : parseMoneyInput(editValor)
    const litros =
      editLitros === litersToInput(editRefill.litros)
        ? editRefill.litros
        : parseLitersInput(editLitros)
    const km =
      editKm === kmToInput(editRefill.km_atual) ? (editRefill.km_atual ?? 0) : parseKmInput(editKm)
    if (valor_total <= 0 || litros <= 0) {
      toast.error("Informe valor e litros válidos")
      return
    }
    setEditSaving(true)
    try {
      await updateFuelRefill(editRefill.id, {
        valor_total,
        litros,
        posto: editPosto.trim() || undefined,
        observacoes: editPosto.trim() || undefined,
        km_atual: km > 0 ? km : undefined,
        data_abastecimento:
          editDate && editDate !== isoToDateInput(editRefill.created_at) ? editDate : undefined,
      })
      toast.success("Abastecimento atualizado")
      setEditRefill(null)
      await refreshRefills(undefined, { revalidate: true })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar")
    } finally {
      setEditSaving(false)
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteRefill) return
    try {
      await deleteFuelRefill(deleteRefill.id, deleteRefill.freight_id)
      toast.success("Abastecimento excluído")
      setDeleteRefill(null)
      await refreshRefills(undefined, { revalidate: true })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir")
    }
  }

  return (
    <AppCanvas>
    <div className="space-y-8">
      <PageHeader
        title="Abastecimento"
        description={
          isMotorista
            ? "Registre abastecimento apenas nos fretes em que você está vinculado"
            : canManageFuel
              ? "Registre abastecimentos em fretes em andamento (motorista do frete)"
              : "Histórico de abastecimentos da frota"
        }
      />

      {isMotorista && !currentDriverId && (
        <p className="glass border-destructive/30 px-4 py-3 text-sm text-destructive">
          Conta de motorista sem vínculo ao cadastro de motoristas. Peça ao administrador para
          associar seu usuário ao registro do motorista.
        </p>
      )}

      {/* KPI strip */}
      {!loadingRefills && visibleRefills.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <Card variant="glass" size="sm">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <CircleDollarSign className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total gasto</p>
                <p className="text-lg font-semibold tabular-nums">{formatBRL(totalValue)}</p>
              </div>
            </CardContent>
          </Card>
          <Card variant="glass" size="sm">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <Fuel className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total em litros</p>
                <p className="text-lg font-semibold tabular-nums">
                  {totalLiters.toLocaleString("pt-BR")} L
                </p>
              </div>
            </CardContent>
          </Card>
          <Card variant="glass" size="sm">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <Route className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Abastecimentos</p>
                <p className="text-lg font-semibold tabular-nums">{visibleRefills.length}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Form card — centered */}
      {canRegisterFuel && (
        <div className="flex justify-center">
          <Card variant="glass" size="sm" className="w-full max-w-2xl">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                  <Fuel className="h-4 w-4 text-primary" />
                </span>
                {allowClosedFuel ? "Abastecimento retroativo (admin)" : "Registrar abastecimento"}
              </CardTitle>
            </CardHeader>

            <Separator />

            <CardContent className="pt-6">
              {allowClosedFuel && (
                <p className={cn("glass-subtle mb-4 px-3 py-2 text-xs text-muted-foreground", SEMANTIC.cautionBorder)}>
                  Modo administrativo: permite lançar abastecimento em frete já encerrado.
                  {presetFreightId && (
                    <>
                      {" "}
                      <Link href={`/dashboard/fretes/${presetFreightId}`} className="text-primary underline">
                        Voltar ao frete
                      </Link>
                    </>
                  )}
                </p>
              )}
              {eligibleFreights.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {allowClosedFuel
                    ? "Nenhum frete com motorista vinculado disponível para abastecimento retroativo."
                    : `Nenhum frete em andamento${isMotorista ? " com você como motorista" : " com motorista vinculado"}. Fretes concluídos ou cancelados não aparecem aqui.`}
                </p>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Freight selector */}
                  <div className="space-y-2">
                    <Label htmlFor="fuel-freight">Ordem de frete</Label>
                    <Select value={freightId} onValueChange={setFreightId}>
                      <SelectTrigger id="fuel-freight">
                        <SelectValue placeholder="Selecione o frete" />
                      </SelectTrigger>
                      <SelectContent>
                        {eligibleFreights.map((f) => (
                          <SelectItem key={f.id} value={f.id}>
                            {f.code} — {f.origin_city} → {f.destination_city} (
                            {FREIGHT_STATUS_LABELS[f.status]})
                            {f.driver_id && canManageFuel && !isMotorista
                              ? ` · ${getDriverName(drivers, f.driver_id) ?? "Motorista"}`
                              : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Truck km block */}
                  {freightId && (
                    selectedFreight?.truck_id ? (
                      <div className="glass-subtle flex items-start gap-3 px-4 py-3">
                        <Gauge className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        <div className="w-full space-y-2">
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                              Quilometragem atual do caminhão
                            </p>
                            <p className="mt-0.5 text-sm">
                              Veículo:{" "}
                              <span className="font-medium">
                                {getTruckLabel(trucks, selectedFreight.truck_id) ?? "—"}
                              </span>
                              {selectedTruck && (
                                <span className="text-muted-foreground">
                                  {" "}· Km na frota: {formatKm(selectedTruck.mileage_km)}
                                </span>
                              )}
                            </p>
                          </div>
                          <Input
                            id="fuel-km"
                            inputMode="numeric"
                            placeholder={
                              selectedTruck
                                ? `Ex.: ${formatKmInput(String(Math.round(selectedTruck.mileage_km)))}`
                                : "Ex.: 185.420"
                            }
                            value={kmDisplay}
                            onChange={(e) => setKmDisplay(formatKmInput(e.target.value))}
                          />
                          <Label htmlFor="fuel-km" className="text-xs font-normal text-muted-foreground">
                            Informe a quilometragem atual do hodômetro.
                          </Label>
                        </div>
                      </div>
                    ) : (
                      <p className={cn("glass-subtle px-4 py-3 text-sm", SEMANTIC.warningText)}>
                        Este frete não tem caminhão vinculado. Peça ao operador para atribuir um
                        veículo antes do abastecimento.
                      </p>
                    )
                  )}

                  <Separator />

                  {/* Value + Liters */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="fuel-valor">
                        Valor <span className="text-destructive">*</span>
                      </Label>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">
                          R$
                        </span>
                        <Input
                          id="fuel-valor"
                          inputMode="numeric"
                          className="pl-9"
                          placeholder="0,00"
                          value={valorDisplay}
                          onChange={(e) => setValorDisplay(formatMoneyInput(e.target.value))}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="fuel-litros">
                        Litros <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="fuel-litros"
                        inputMode="decimal"
                        placeholder="Ex.: 350,5"
                        value={litrosDisplay}
                        onChange={(e) => setLitrosDisplay(formatLitersInput(e.target.value))}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="fuel-posto">Posto / observação</Label>
                    <Input
                      id="fuel-posto"
                      placeholder="Nome do posto ou cidade"
                      value={posto}
                      onChange={(e) => setPosto(e.target.value)}
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={saving || !freightId || !selectedFreight?.truck_id}
                  >
                    {saving ? "Salvando..." : "Registrar abastecimento"}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {!canRegisterFuel && !isMotorista && (
        <p className="text-sm text-muted-foreground">
          Você não tem permissão para registrar abastecimentos. Apenas visualização do histórico.
        </p>
      )}

      {/* History table */}
      <Card variant="glass" size="sm">
        <CardHeader className="flex-col items-start gap-3 pb-0 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">
            {isMotorista ? "Meus abastecimentos" : "Histórico de abastecimentos"}
          </CardTitle>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <CompetenciaNavigator
              mes={competencia.mes}
              ano={competencia.ano}
              onPrevious={() => handleCompetenciaShift(-1)}
              onNext={() => handleCompetenciaShift(1)}
              nextDisabled={!canGoForward}
            />
            <ListSearchField
              value={fuelSearch}
              onChange={setFuelSearch}
              placeholder={
                isMotorista
                  ? "Buscar por frete ou posto..."
                  : "Buscar por frete, posto ou motorista..."
              }
              className="w-full sm:w-64"
            />
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-y bg-muted/40">
                <th className="px-5 py-3 text-left font-medium text-muted-foreground">Frete</th>
                {!isMotorista && (
                  <th className="px-5 py-3 text-left font-medium text-muted-foreground">Motorista</th>
                )}
                <th className="px-5 py-3 text-left font-medium text-muted-foreground">Descrição</th>
                <th className="px-5 py-3 text-right font-medium text-muted-foreground">Km</th>
                <th className="px-5 py-3 text-right font-medium text-muted-foreground">Litros</th>
                <th className="px-5 py-3 text-right font-medium text-muted-foreground">Valor</th>
                <th className="px-5 py-3 text-left font-medium text-muted-foreground">Data</th>
                {canManageFuel && (
                  <th className="px-5 py-3 text-right font-medium text-muted-foreground">Ações</th>
                )}
              </tr>
            </thead>
            <tbody>
              {loadingRefills ? (
                <tr>
                  <td
                    colSpan={canManageFuel ? (isMotorista ? 7 : 8) : isMotorista ? 6 : 7}
                    className="px-5 py-10 text-center text-muted-foreground"
                  >
                    Carregando histórico...
                  </td>
                </tr>
              ) : refillsError ? (
                <tr>
                  <td
                    colSpan={canManageFuel ? (isMotorista ? 7 : 8) : isMotorista ? 6 : 7}
                    className="px-5 py-10 text-center text-destructive"
                  >
                    Não foi possível carregar o histórico. Verifique se a API está no ar e tente
                    novamente.
                  </td>
                </tr>
              ) : searchFilteredRefills.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManageFuel ? (isMotorista ? 7 : 8) : isMotorista ? 6 : 7}
                    className="p-0"
                  >
                    <EmptyState
                      title={fuelSearch ? "Nenhum resultado encontrado" : "Nenhum abastecimento registrado"}
                      description={
                        fuelSearch
                          ? "Tente ajustar o termo de busca."
                          : isMotorista
                            ? "Quando você registrar um abastecimento nos seus fretes, ele aparece aqui."
                            : "Registre o primeiro abastecimento usando o formulário acima."
                      }
                      className="rounded-none border-0"
                    />
                  </td>
                </tr>
              ) : (
                searchFilteredRefills.map((entry) => {
                  const freight = freightMap.get(entry.freight_id)
                  return (
                    <tr
                      key={entry.id}
                      className="border-b transition-colors last:border-0 hover:bg-muted/30"
                    >
                      <td className="px-5 py-3">
                        <Link
                          href={`/dashboard/fretes/${entry.freight_id}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {freight?.code ?? entry.freight_code ?? entry.freight_id.slice(0, 8)}
                        </Link>
                      </td>
                      {!isMotorista && (
                        <td className="px-5 py-3 text-muted-foreground">
                          {resolveDriverDisplayName(entry, drivers)}
                        </td>
                      )}
                      <td className="px-5 py-3 text-muted-foreground">
                        {entry.posto ?? entry.cidade ?? "Abastecimento"}
                        {entry.posto && entry.cidade ? ` · ${entry.cidade}` : ""}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums text-muted-foreground">
                        {entry.km_atual != null ? formatKm(entry.km_atual) : "—"}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums">
                        {entry.litros.toLocaleString("pt-BR")} L
                      </td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums">
                        {formatBRL(entry.valor_total)}
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {formatDate(entry.created_at)}
                      </td>
                      {canManageFuel && (
                        <td className="px-5 py-3 text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => openEdit(entry)}
                              aria-label="Editar abastecimento"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => setDeleteRefill(entry)}
                              aria-label="Excluir abastecimento"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={Boolean(editRefill)} onOpenChange={(o) => !o && setEditRefill(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar abastecimento</DialogTitle>
            <DialogDescription>Ajuste valor, litros, posto, data ou quilometragem.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid gap-2">
              <Label htmlFor="edit-fuel-valor">Valor (R$)</Label>
              <Input id="edit-fuel-valor" value={editValor} onChange={(e) => setEditValor(formatMoneyInput(e.target.value))} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-fuel-litros">Litros</Label>
              <Input id="edit-fuel-litros" value={editLitros} onChange={(e) => setEditLitros(formatLitersInput(e.target.value))} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-fuel-posto">Posto / observação</Label>
              <Input id="edit-fuel-posto" value={editPosto} onChange={(e) => setEditPosto(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-fuel-km">Quilometragem</Label>
              <Input id="edit-fuel-km" value={editKm} onChange={(e) => setEditKm(formatKmInput(e.target.value))} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-fuel-date">Data</Label>
              <Input id="edit-fuel-date" type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditRefill(null)} disabled={editSaving}>
              Cancelar
            </Button>
            <Button onClick={handleEditSave} disabled={editSaving}>
              {editSaving ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteRefill)} onOpenChange={(o) => !o && setDeleteRefill(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir abastecimento</DialogTitle>
            <DialogDescription>
              Esta ação cancela o lançamento financeiro vinculado e remove o custo do frete. Deseja
              continuar?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteRefill(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDeleteConfirm}>
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </AppCanvas>
  )
}
