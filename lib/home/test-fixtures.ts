/** Fixtures dos testes de `lib/home` (não é teste). */
import type { Driver, FinanceEntry, FreightOrder, Maintenance } from "@/types"

export const NOW = new Date(2026, 11, 10, 9, 0)

export function freight(over: Partial<FreightOrder> = {}): FreightOrder {
  return {
    id: "f1",
    tenant_id: "t",
    code: "OF-1",
    customer_id: "c",
    origin_city: "Campinas",
    origin_state: "SP",
    destination_city: "Santos",
    destination_state: "SP",
    cargo_description: "",
    value_brl: 1000,
    freight_type: "carga_geral",
    status: "em_transporte",
    driver_id: "d1",
    truck_id: "t1",
    km_inicial: 100,
    created_at: "2026-12-01T10:00:00Z",
    updated_at: "2026-12-01T10:00:00Z",
    ...over,
  }
}

export function driver(over: Partial<Driver> = {}): Driver {
  return {
    id: "d1",
    tenant_id: "t",
    name: "Pedro",
    cpf: "000",
    cnh_number: "000",
    cnh_category: "E",
    cnh_expires_at: "2030-01-01",
    status: "ativo",
    created_at: "2026-01-01T00:00:00Z",
    ...over,
  }
}

export function maintenance(over: Partial<Maintenance> = {}): Maintenance {
  return {
    id: "m1",
    truck_id: "t1",
    tipo: "preventiva",
    status: "agendada",
    descricao: "Revisão",
    data_agendada: "2026-12-15",
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    ...over,
  }
}

export function entry(over: Partial<FinanceEntry> = {}): FinanceEntry {
  return {
    id: "e1",
    tipo: "receita",
    categoria: "Frete",
    descricao: "Frete OF-1",
    valor: 1000,
    status: "pendente",
    data_vencimento: "2026-12-12",
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    ...over,
  }
}
