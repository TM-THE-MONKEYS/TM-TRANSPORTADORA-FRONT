"use client"

import { useMemo } from "react"
import useSWR from "swr"
import { EntityFilterSelect } from "@/components/shared/entity-filter-select"
import { useOperationContext } from "@/hooks/use-operation-context"
import { listCustomers } from "@/lib/api/services/freight"
import { getTruckLabel } from "@/lib/freight/active-trip"

export type OperationFilterValues = {
  driverId?: string
  truckId?: string
  clientId?: string
}

type OperationFiltersProps = {
  show: (keyof OperationFilterValues)[]
  values: OperationFilterValues
  onChange: (patch: OperationFilterValues) => void
}

/**
 * Selects de motorista, caminhão e cliente. Com motorista escolhido, só lista os
 * caminhões dos fretes dele; trocar o motorista limpa o caminhão.
 */
export function OperationFilters({ show, values, onChange }: OperationFiltersProps) {
  const showDriver = show.includes("driverId")
  const showTruck = show.includes("truckId")
  const showClient = show.includes("clientId")

  const { drivers, trucks, freights } = useOperationContext({
    drivers: showDriver,
    trucks: showTruck,
    freights: showDriver && showTruck,
  })
  const { data: customers } = useSWR(showClient ? "customers" : null, () => listCustomers(), {
    revalidateOnFocus: false,
  })

  const truckItems = useMemo(() => {
    const ofDriver =
      values.driverId &&
      new Set(freights.filter((f) => f.driver_id === values.driverId).map((f) => f.truck_id))
    return trucks
      .filter((t) => !ofDriver || ofDriver.has(t.id))
      .map((t) => ({ id: t.id, label: getTruckLabel(trucks, t.id) ?? `${t.plate} — ${t.model}` }))
  }, [trucks, freights, values.driverId])

  return (
    <>
      {showDriver && (
        <EntityFilterSelect
          value={values.driverId}
          onValueChange={(driverId) => onChange({ driverId, truckId: undefined })}
          items={drivers.map((d) => ({ id: d.id, label: d.name }))}
          allLabel="Motoristas"
        />
      )}
      {showTruck && (
        <EntityFilterSelect
          value={values.truckId}
          onValueChange={(truckId) => onChange({ truckId })}
          items={truckItems}
          allLabel="Caminhões"
        />
      )}
      {showClient && (
        <EntityFilterSelect
          value={values.clientId}
          onValueChange={(clientId) => onChange({ clientId })}
          items={(customers ?? []).map((c) => ({ id: c.id, label: c.name ?? "Sem nome" }))}
          allLabel="Clientes"
        />
      )}
    </>
  )
}
