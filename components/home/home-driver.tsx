"use client"

import { useState } from "react"
import { toast } from "sonner"
import { EndOdometerDialog, StartTripDialog } from "@/components/fretes/start-trip-dialog"
import { useDriverTrip } from "@/hooks/use-driver-trip"
import { advanceFreightStatus } from "@/lib/api/services/freight"
import { driverPhrase } from "@/lib/home/greeting"
import type { QuickAction } from "@/lib/home/quick-actions"
import { FREIGHT_STATUS_LABELS, nextFreightStatus } from "@/lib/freight/status"
import type { FreightOrder } from "@/types"
import { DriverTripCard } from "./driver-trip-card"
import { HomeGreeting } from "./home-greeting"
import { HomeLayout } from "./home-layout"
import { QuickActions } from "./quick-actions"

type GreetingProps = { title: string; dateLabel: string; roleLabel: string }

/** Início do motorista: "Sua viagem" no lugar dos números de gestão. Sem valores. */
export function DriverHome({
  greeting,
  actions,
  driverId,
  canStatus,
}: {
  greeting: GreetingProps
  actions: QuickAction[]
  driverId: string | null
  canStatus: boolean
}) {
  const trip = useDriverTrip(driverId)
  const [starting, setStarting] = useState<FreightOrder | null>(null)
  const [finishing, setFinishing] = useState<FreightOrder | null>(null)

  async function deliverAfterOdometer(updated: FreightOrder) {
    // Mesmo fluxo de "Meus fretes": KM final e então entregue.
    if (nextFreightStatus(updated.status) !== "entregue") {
      void trip.mutate()
      return
    }
    try {
      await advanceFreightStatus(updated.id)
      toast.success(`${updated.code} → ${FREIGHT_STATUS_LABELS.entregue}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao marcar entrega")
    } finally {
      void trip.mutate()
    }
  }

  return (
    <HomeLayout
      greeting={
        <HomeGreeting
          {...greeting}
          phrase={!driverId ? "Conta sem vínculo de motorista." : trip.isLoading ? null : trip.error ? "Não foi possível ler sua viagem agora." : driverPhrase(trip.current)}
        />
      }
      main={
        <DriverTripCard
          linked={Boolean(driverId)}
          current={trip.current}
          upcoming={trip.upcoming}
          upcomingTotal={trip.upcomingTotal}
          isLoading={trip.isLoading}
          error={trip.error}
          onRetry={trip.retry}
          canStatus={canStatus}
          onStart={setStarting}
          onFinish={setFinishing}
        />
      }
      side={driverId ? <QuickActions actions={actions} title="Atalhos" size="lg" highlightFirst={false} delay={120} /> : null}
      footer={
        <>
          <StartTripDialog
            freight={starting}
            open={starting != null}
            onOpenChange={(open) => !open && setStarting(null)}
            onSuccess={() => void trip.mutate()}
          />
          <EndOdometerDialog
            freight={finishing}
            open={finishing != null}
            onOpenChange={(open) => !open && setFinishing(null)}
            onSuccess={(updated) => void deliverAfterOdometer(updated)}
          />
        </>
      }
    />
  )
}
