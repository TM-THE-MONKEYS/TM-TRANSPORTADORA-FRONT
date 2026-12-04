"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import useSWR, { mutate } from "swr"
import { Pencil, Plus, Trash2, TrendingDown, TrendingUp } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { PageHeader } from "@/components/shared/page-header"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryErrorState } from "@/components/shared/query-error-state"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { ListPage } from "@/components/shared/list-page"
import { ListStatTile } from "@/components/shared/list-stat-tile"
import { FilterBar } from "@/components/shared/filter-bar"
import { OperationFilters } from "@/components/shared/operation-filters"
import { ListPagination } from "@/components/shared/list-pagination"
import { StatusFilterChips } from "@/components/shared/status-filter-chips"
import { ClickableListCard } from "@/components/shared/clickable-list-card"
import { listTrucks, deleteTruck } from "@/lib/api/services/fleet"
import { getFreightsSummary } from "@/lib/api/services/freight"
import { formatDateBR } from "@/lib/format/dates"
import { formatBRL } from "@/lib/format/currency"
import { findActiveFreightByTruck } from "@/lib/freight/active-trip"
import { getEffectiveTruckStatus, TRUCK_STATUS_LABELS } from "@/lib/fleet/truck-availability"
import { ActiveTripLink } from "@/components/shared/active-trip-link"
import { statusDotClass, STATUS_TONE, TRUCK_STATUS_TONE } from "@/lib/ui/status-colors"
import { useCompetencia } from "@/hooks/use-competencia"
import { useListFilters } from "@/hooks/use-list-filters"
import { useOperationContext } from "@/hooks/use-operation-context"
import { usePermission } from "@/hooks/use-permission"
import { PERMISSIONS } from "@/lib/rbac/permissions"
import type { TruckStatus } from "@/types"

const STATUS_ORDER: Array<TruckStatus | "all"> = [
  "all",
  "disponivel",
  "em_viagem",
  "em_manutencao",
  "inativo",
]

type ListFilters = {
  search: string
  status: TruckStatus | "all"
  driverId?: string
  truckId?: string
  clientId?: string
}

// Todas as chaves presentes: é por elas que se contam os filtros ativos.
const INITIAL_FILTERS: ListFilters = {
  search: "",
  status: "all",
  driverId: undefined,
  truckId: undefined,
  clientId: undefined,
}

export function FleetListView() {
  const router = useRouter()
  const canWrite = usePermission(PERMISSIONS.fleetWrite)
  const { competencia, shift, canGoForward } = useCompetencia()
  const { values, set, clear, activeCount, hasActive, pagination } = useListFilters(INITIAL_FILTERS, {
    resetKey: `${competencia.ano}-${competencia.mes}`,
  })
  const { page, pageSize } = pagination
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const { freights } = useOperationContext({ drivers: false, trucks: false })

  const { data: summary, isLoading: loadingSummary, error: summaryError } = useSWR(
    ["freights-summary-fleet", competencia.mes, competencia.ano, values.driverId],
    () => getFreightsSummary({ competencia, driverId: values.driverId }),
    { keepPreviousData: true },
  )
  const queryKey = [
    "trucks",
    values.search,
    page,
    pageSize,
    values.status,
    competencia.mes,
    competencia.ano,
    values.driverId,
  ] as const
  const { data, isLoading, error, mutate: revalidate } = useSWR(queryKey, () =>
    listTrucks(page, pageSize, {
      search: values.search.trim() || undefined,
      status: values.status === "all" ? undefined : values.status,
      competencia,
      driverId: values.driverId,
    }),
  )

  const items = data?.items ?? []

  const withStatus = useMemo(
    () =>
      items.map((t) => ({
        truck: t,
        effectiveStatus: getEffectiveTruckStatus(t, freights),
      })),
    [items, freights],
  )

  async function handleDelete() {
    if (!deleteId) return
    setDeleting(true)
    try {
      await deleteTruck(deleteId)
      toast.success("Caminhão excluído")
      await mutate((key) => Array.isArray(key) && key[0] === "trucks")
      setDeleteId(null)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao excluir")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <ListPage
      header={
        <PageHeader
          title="Gestão de frota"
          description="Caminhões, documentação e disponibilidade"
          actions={
            canWrite && (
              <Button asChild>
                <Link href="/dashboard/frota/novo">
                  <Plus className="h-4 w-4" />
                  Novo caminhão
                </Link>
              </Button>
            )
          }
        />
      }
      stats={
        <div className="grid gap-3 sm:grid-cols-2">
          <ListStatTile
            icon={TrendingUp}
            label="Faturamento bruto"
            value={
              loadingSummary ? "..." : summaryError ? "—" : formatBRL(summary?.faturamento_bruto ?? 0)
            }
            accent={STATUS_TONE.success.bg}
          />
          <ListStatTile
            icon={TrendingDown}
            label="Gastos"
            value={loadingSummary ? "..." : summaryError ? "—" : formatBRL(summary?.gastos ?? 0)}
            accent={STATUS_TONE.danger.bg}
          />
        </div>
      }
      toolbar={
        <FilterBar
          competencia={{ ...competencia, onShift: shift, nextDisabled: !canGoForward }}
          search={{
            value: values.search,
            onChange: (search) => set({ search }),
            placeholder: "Buscar por placa ou modelo...",
          }}
          activeCount={activeCount}
          onClear={clear}
          chips={
            <StatusFilterChips
              value={values.status}
              onChange={(status) => set({ status })}
              chips={STATUS_ORDER.map((s) => ({
                value: s,
                label: s === "all" ? "Todos" : TRUCK_STATUS_LABELS[s],
                dotClassName: s !== "all" ? statusDotClass(TRUCK_STATUS_TONE[s]) : undefined,
              }))}
            />
          }
        >
          <OperationFilters show={["driverId"]} values={values} onChange={set} />
        </FilterBar>
      }
    >
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-36 rounded-xl" />
          <Skeleton className="h-36 rounded-xl" />
        </div>
      ) : error ? (
        <QueryErrorState
          description={error instanceof Error ? error.message : "Falha ao carregar a frota."}
          onRetry={() => void revalidate()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title={hasActive ? "Nenhum resultado" : "Frota vazia"}
          description={
            hasActive
              ? "Nenhum caminhão encontrado com os filtros aplicados."
              : "Nenhum caminhão nesta competência."
          }
          actionLabel={
            hasActive
              ? "Limpar filtros"
              : canWrite
                ? "Novo caminhão"
                : undefined
          }
          onAction={
            hasActive
              ? clear
              : canWrite
                ? () => router.push("/dashboard/frota/novo")
                : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
          {withStatus.map(({ truck: t, effectiveStatus }) => (
            <ClickableListCard
              key={t.id}
              onActivate={() => router.push(`/dashboard/frota/${t.id}`)}
              accent={
                <div
                  className={`absolute left-0 top-0 h-full w-1 ${statusDotClass(TRUCK_STATUS_TONE[effectiveStatus])}`}
                />
              }
            >
              <CardContent className="p-4 pl-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-semibold">{t.plate}</p>
                    <p className="text-sm text-muted-foreground">
                      {t.brand} {t.model} · {t.year}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={effectiveStatus === "disponivel" ? "success" : "secondary"}>
                      {TRUCK_STATUS_LABELS[effectiveStatus] ?? effectiveStatus}
                    </Badge>
                    {canWrite && (
                      <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon" asChild aria-label="Editar">
                          <Link href={`/dashboard/frota/${t.id}/editar`}>
                            <Pencil className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Excluir"
                          onClick={() => setDeleteId(t.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
                <p className="mt-2 text-sm">{t.mileage_km.toLocaleString("pt-BR")} km</p>
                <div onClick={(e) => e.stopPropagation()}>
                  <ActiveTripLink freight={findActiveFreightByTruck(freights, t.id)} />
                </div>
                {t.license_expires_at && (
                  <p className="text-xs text-muted-foreground">
                    Licenciamento: {formatDateBR(t.license_expires_at)}
                  </p>
                )}
              </CardContent>
            </ClickableListCard>
          ))}
          </div>
          {(data?.total ?? 0) > 0 ? (
            <ListPagination {...pagination} total={data?.total ?? 0} />
          ) : null}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Excluir caminhão?"
        description="O registro será removido da frota. Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </ListPage>
  )
}
