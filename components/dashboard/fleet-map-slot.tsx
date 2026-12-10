import type { MonitorTruck } from "@/lib/fleet/monitor-status"

/**
 * Ponto de extensão do mapa (Etapas 2–4 da pesquisa de mapas e rotas).
 * Recebe a mesma lista do monitor; `MonitorTruck.position` ainda não é
 * preenchido. Sem lib de mapa, chave ou custo por enquanto.
 */
export function FleetMapSlot(_props: { items: MonitorTruck[] }) {
  return null
}
