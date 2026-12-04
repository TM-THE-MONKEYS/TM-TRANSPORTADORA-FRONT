import { Suspense } from "react"
import { MaintenanceView } from "@/components/manutencao/maintenance-view"

export default function ManutencaoPage() {
  return (
    <Suspense fallback={null}>
      <MaintenanceView />
    </Suspense>
  )
}
