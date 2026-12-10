"use client"

import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import type { MonitorTruck } from "@/lib/fleet/monitor-status"
import { TruckMonitorCard } from "./truck-monitor-card"

const GRID = "grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"

export function FleetMonitorGridSkeleton() {
  return (
    <div className={GRID} aria-busy="true" aria-label="Carregando caminhões">
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} className="h-44 rounded-xl bg-foreground/10" />
      ))}
    </div>
  )
}

export function FleetMonitorGrid({
  items,
  hasTrucks,
  onShowAll,
  onCreateTruck,
}: {
  items: MonitorTruck[]
  /** Há caminhões cadastrados (vazio por filtro × frota vazia). */
  hasTrucks: boolean
  onShowAll: () => void
  onCreateTruck?: () => void
}) {
  if (!hasTrucks) {
    return (
      <EmptyState
        title="Nenhum caminhão cadastrado"
        description="Cadastre a frota para acompanhar as viagens aqui."
        actionLabel={onCreateTruck ? "Cadastrar caminhão" : undefined}
        onAction={onCreateTruck}
      />
    )
  }
  if (items.length === 0) {
    return (
      <EmptyState
        title="Nenhum caminhão neste filtro"
        description="Tente outro filtro ou limpe a busca."
        actionLabel="Ver todos"
        onAction={onShowAll}
      />
    )
  }
  return (
    <ul role="list" className={GRID}>
      {items.map((item) => (
        <TruckMonitorCard key={item.truck.id} item={item} />
      ))}
    </ul>
  )
}
