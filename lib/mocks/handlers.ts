import { permissionsForRole } from "@/lib/rbac/permissions"
import { ApiError } from "@/lib/api/errors"
import type { CreateUserInput } from "@/lib/api/services/users"
import { DEMO_BRANCHES, DEMO_TENANT } from "@/lib/mocks/seed"
import { generateId, mockStore } from "@/lib/mocks/store"
import { canDriverRefuelFreight, isFreightOpenForFuel } from "@/lib/fuel/eligibility"
import { truckHasActiveFreight } from "@/lib/fleet/truck-availability"
import { nextFreightStatus } from "@/lib/freight/status"
import { parseLocalDate } from "@/lib/format/dates"
import type {
  AuthTokens,
  AuthUser,
  DashboardFilters,
  DashboardKpis,
  Driver,
  DriverStatus,
  FreightEvent,
  FreightOccurrence,
  FreightOrder,
  FreightStatus,
  Paginated,
  Truck,
  TruckImplement,
  TruckStatus,
  UserRead,
} from "@/types"

import { mockLogin, mockMe, mockForgotPassword, mockResetPassword, mockChangePassword } from "@/lib/mocks/auth"

export { mockLogin, mockMe, mockForgotPassword, mockResetPassword, mockChangePassword }

function syncMockTruckStatus(truckId: string): void {
  const idx = mockStore.trucks.findIndex((t) => t.id === truckId)
  if (idx < 0) return
  const truck = mockStore.trucks[idx]
  if (truck.status === "em_manutencao" || truck.status === "inativo") return

  const onTrip = truckHasActiveFreight(mockStore.freights, truckId)
  mockStore.trucks[idx] = {
    ...truck,
    status: onTrip ? "em_viagem" : "disponivel",
  }
}

function syncMockTrucksForFreight(freight: FreightOrder, previousTruckId?: string | null): void {
  if (freight.truck_id) syncMockTruckStatus(freight.truck_id)
  if (previousTruckId && previousTruckId !== freight.truck_id) {
    syncMockTruckStatus(previousTruckId)
  }
}

function paginate<T>(items: T[], page = 1, pageSize = 20): Paginated<T> {
  const start = (page - 1) * pageSize
  const slice = items.slice(start, start + pageSize)
  return {
    items: slice,
    total: items.length,
    page,
    page_size: pageSize,
    pages: Math.max(1, Math.ceil(items.length / pageSize)),
  }
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

function matchesCompetencia(
  iso: string | null | undefined,
  competencia?: { mes: number; ano: number },
): boolean {
  if (!competencia) return true
  if (!iso) return false
  const d = parseLocalDate(iso)
  return d.getMonth() + 1 === competencia.mes && d.getFullYear() === competencia.ano
}

function freightInCompetencia(
  freight: FreightOrder,
  competencia?: { mes: number; ano: number },
): boolean {
  return matchesCompetencia(freight.deadline_at ?? freight.created_at, competencia)
}

export async function mockBranches() {
  await delay(100)
  return DEMO_BRANCHES
}

export async function mockDashboardKpis(_filters?: DashboardFilters): Promise<DashboardKpis> {
  await delay(200)
  return mockStore.kpis
}

export async function mockListTrucks(
  page = 1,
  pageSize = 20,
  searchOrFilters?: string | {
    search?: string
    status?: TruckStatus
    competencia?: { mes: number; ano: number }
    driverId?: string
  },
): Promise<Paginated<Truck>> {
  await delay(200)
  const filters =
    typeof searchOrFilters === "string" ? { search: searchOrFilters } : searchOrFilters ?? {}
  let items = mockStore.trucks
  if (filters.status) {
    items = items.filter((t) => t.status === filters.status)
  }
  if (filters.competencia || filters.driverId) {
    const truckIds = new Set(
      mockStore.freights
        .filter((f) => {
          if (filters.driverId && f.driver_id !== filters.driverId) return false
          if (filters.competencia && !freightInCompetencia(f, filters.competencia)) return false
          return Boolean(f.truck_id)
        })
        .map((f) => f.truck_id as string),
    )
    items = items.filter((t) => truckIds.has(t.id))
  }
  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase()
    items = items.filter(
      (t) =>
        t.plate.toLowerCase().includes(q) ||
        t.model.toLowerCase().includes(q) ||
        t.brand.toLowerCase().includes(q),
    )
  }
  return paginate(items, page, pageSize)
}

export async function mockGetTruck(id: string): Promise<Truck | null> {
  await delay(100)
  return mockStore.trucks.find((t) => t.id === id) ?? null
}

export async function mockCreateTruck(data: Omit<Truck, "id" | "created_at" | "tenant_id">): Promise<Truck> {
  await delay(200)
  const truck: Truck = {
    ...data,
    id: generateId("truck"),
    tenant_id: DEMO_TENANT.id,
    created_at: new Date().toISOString(),
  }
  mockStore.trucks = [truck, ...mockStore.trucks]
  return truck
}

export async function mockUpdateTruck(id: string, data: Partial<Truck>): Promise<Truck> {
  await delay(200)
  const idx = mockStore.trucks.findIndex((t) => t.id === id)
  if (idx < 0) throw new Error("Caminhão não encontrado")
  mockStore.trucks[idx] = { ...mockStore.trucks[idx], ...data }
  return mockStore.trucks[idx]
}

export async function mockDeleteTruck(id: string): Promise<void> {
  await delay(200)
  mockStore.trucks = mockStore.trucks.filter((t) => t.id !== id)
}

export async function mockListImplements(truckId: string): Promise<TruckImplement[]> {
  await delay(100)
  return mockStore.implements.filter((i) => i.truck_id === truckId)
}

export async function mockCreateImplement(
  truckId: string,
  data: Omit<TruckImplement, "id" | "truck_id" | "tenant_id" | "created_at">,
): Promise<TruckImplement> {
  await delay(200)
  const implement: TruckImplement = {
    ...data,
    id: generateId("imp"),
    truck_id: truckId,
    created_at: new Date().toISOString(),
  }
  mockStore.implements = [implement, ...mockStore.implements]
  return implement
}

export async function mockUpdateImplement(
  truckId: string,
  implementId: string,
  data: Partial<Omit<TruckImplement, "id" | "truck_id" | "tenant_id" | "created_at">>,
): Promise<TruckImplement> {
  await delay(200)
  const idx = mockStore.implements.findIndex(
    (i) => i.id === implementId && i.truck_id === truckId,
  )
  if (idx < 0) throw new Error("Implemento não encontrado")
  mockStore.implements[idx] = { ...mockStore.implements[idx], ...data }
  return mockStore.implements[idx]
}

export async function mockDeleteImplement(truckId: string, implementId: string): Promise<void> {
  await delay(200)
  mockStore.implements = mockStore.implements.filter(
    (i) => !(i.id === implementId && i.truck_id === truckId),
  )
}

/** Mock de GET /drivers/catalog: só id, nome e comissão. */
export async function mockDriverCatalog(): Promise<{ id: string; name: string; commission_pct?: number }[]> {
  await delay(100)
  return mockStore.drivers.map((d) => ({ id: d.id, name: d.name, commission_pct: d.commission_pct }))
}

export async function mockListDrivers(
  page = 1,
  pageSize = 20,
  filters?: {
    search?: string
    status?: DriverStatus
    competencia?: { mes: number; ano: number }
    truckId?: string
  },
): Promise<Paginated<Driver>> {
  await delay(200)
  let items = mockStore.drivers
  if (filters?.status) {
    items = items.filter((d) => d.status === filters.status)
  }
  if (filters?.competencia || filters?.truckId) {
    const driverIds = new Set(
      mockStore.freights
        .filter((f) => {
          if (filters.truckId && f.truck_id !== filters.truckId) return false
          if (filters.competencia && !freightInCompetencia(f, filters.competencia)) return false
          return Boolean(f.driver_id)
        })
        .map((f) => f.driver_id as string),
    )
    items = items.filter((d) => driverIds.has(d.id))
  }
  if (filters?.search?.trim()) {
    const q = filters.search.trim().toLowerCase()
    items = items.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.cnh_number.toLowerCase().includes(q) ||
        (d.cpf ?? "").toLowerCase().includes(q),
    )
  }
  items = [...items].sort((a, b) => {
    const rank = (s: DriverStatus) => (s === "ativo" ? 0 : 1)
    const byStatus = rank(a.status) - rank(b.status)
    if (byStatus !== 0) return byStatus
    return a.name.localeCompare(b.name, "pt-BR")
  })
  return paginate(items, page, pageSize)
}

export async function mockGetDriver(id: string): Promise<Driver | null> {
  await delay(100)
  return mockStore.drivers.find((d) => d.id === id) ?? null
}

export async function mockCreateDriver(
  data: Omit<Driver, "id" | "created_at" | "tenant_id">,
): Promise<Driver> {
  await delay(200)
  const driver: Driver = {
    ...data,
    id: generateId("drv"),
    tenant_id: DEMO_TENANT.id,
    created_at: new Date().toISOString(),
  }
  mockStore.drivers = [driver, ...mockStore.drivers]
  return driver
}

export async function mockUpdateDriver(id: string, data: Partial<Driver>): Promise<Driver> {
  await delay(200)
  const idx = mockStore.drivers.findIndex((d) => d.id === id)
  if (idx < 0) throw new Error("Motorista não encontrado")
  mockStore.drivers[idx] = { ...mockStore.drivers[idx], ...data }
  return mockStore.drivers[idx]
}

export async function mockDeleteDriver(id: string): Promise<void> {
  await delay(200)
  const driver = mockStore.drivers.find((d) => d.id === id)
  if (driver?.user_id) {
    const entry = Object.entries(mockStore.users).find(([, u]) => u.id === driver.user_id)
    if (entry) delete mockStore.users[entry[0]]
  }
  if (driver?.name) {
    for (const refill of mockStore.fuelRefills ?? []) {
      if (refill.driver_id === id) {
        refill.driver_id = null
        refill.driver_name = driver.name
      }
    }
  }
  mockStore.drivers = mockStore.drivers.filter((d) => d.id !== id)
}

export async function mockCreateDriverAccount(
  id: string,
  data: { email: string; password: string },
): Promise<Driver> {
  await delay(200)
  const idx = mockStore.drivers.findIndex((d) => d.id === id)
  if (idx < 0) throw new ApiError(404, "Motorista não encontrado")
  const driver = mockStore.drivers[idx]
  if (driver.user_id) throw new ApiError(409, "Motorista já possui conta de acesso")

  const email = data.email.trim().toLowerCase()
  if (mockStore.users[email]) {
    throw new ApiError(409, "E-mail já cadastrado para outro usuário")
  }

  const userId = generateId("user")
  mockStore.users[email] = {
    id: userId,
    email,
    name: driver.name,
    role: "motorista",
    tenant_id: DEMO_TENANT.id,
    branch_id: DEMO_BRANCHES[0]?.id ?? null,
    driver_id: id,
    permissions: [],
    password: data.password,
    must_change_password: true,
  }

  mockStore.drivers[idx] = {
    ...driver,
    user_id: userId,
    email,
    temporary_password: null,
  }
  return { ...mockStore.drivers[idx], temporary_password: data.password }
}

export async function mockResetDriverPassword(
  id: string,
  data: { password: string },
): Promise<{ message: string }> {
  await delay(200)
  const driver = mockStore.drivers.find((d) => d.id === id)
  if (!driver) throw new ApiError(404, "Motorista não encontrado")
  if (!driver.user_id) throw new ApiError(404, "Motorista não possui conta de acesso")

  const entry = Object.entries(mockStore.users).find(([, u]) => u.id === driver.user_id)
  if (!entry) throw new ApiError(404, "Motorista não possui conta de acesso")
  mockStore.users[entry[0]] = {
    ...entry[1],
    password: data.password,
    must_change_password: true,
  }
  return { message: "Senha redefinida com sucesso" }
}

/** Removes login user; keeps driver (clears user_id / email). */
export async function mockDeleteDriverAccount(id: string): Promise<Driver> {
  await delay(200)
  const idx = mockStore.drivers.findIndex((d) => d.id === id)
  if (idx < 0) throw new ApiError(404, "Motorista não encontrado")
  const driver = mockStore.drivers[idx]
  if (!driver.user_id) throw new ApiError(404, "Motorista não possui conta de acesso")

  const entry = Object.entries(mockStore.users).find(([, u]) => u.id === driver.user_id)
  if (entry) delete mockStore.users[entry[0]]

  mockStore.drivers[idx] = {
    ...driver,
    user_id: null,
    email: null,
    temporary_password: null,
  }
  return mockStore.drivers[idx]
}

export async function mockListFreights(
  page = 1,
  pageSize = 20,
  filters?: {
    driverId?: string
    truckId?: string
    clientId?: string
    status?: FreightStatus
    search?: string
    competencia?: { mes: number; ano: number }
  },
): Promise<Paginated<FreightOrder>> {
  await delay(200)
  let items = mockStore.freights
  if (filters?.driverId) items = items.filter((f) => f.driver_id === filters.driverId)
  if (filters?.truckId) items = items.filter((f) => f.truck_id === filters.truckId)
  if (filters?.clientId) items = items.filter((f) => f.customer_id === filters.clientId)
  if (filters?.status) items = items.filter((f) => f.status === filters.status)
  if (filters?.competencia) {
    items = items.filter((f) => freightInCompetencia(f, filters.competencia))
  }
  if (filters?.search?.trim()) {
    const q = filters.search.trim().toLowerCase()
    items = items.filter(
      (f) =>
        f.code.toLowerCase().includes(q) ||
        (f.customer_name ?? "").toLowerCase().includes(q) ||
        f.origin_city.toLowerCase().includes(q) ||
        f.destination_city.toLowerCase().includes(q) ||
        (f.stops ?? []).some((s) => s.city.toLowerCase().includes(q)),
    )
  }
  return paginate(items, page, pageSize)
}

export async function mockGetFreight(id: string): Promise<FreightOrder | null> {
  await delay(100)
  return mockStore.freights.find((f) => f.id === id) ?? null
}

export async function mockCreateFreight(
  data: Omit<FreightOrder, "id" | "code" | "created_at" | "updated_at" | "tenant_id" | "status"> & {
    status?: FreightStatus
  },
): Promise<FreightOrder> {
  await delay(200)
  const n = mockStore.freights.length + 1
  const freight: FreightOrder = {
    ...data,
    id: generateId("frt"),
    tenant_id: DEMO_TENANT.id,
    code: `OF-2026-${String(n).padStart(4, "0")}`,
    status: data.status ?? "em_transporte",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  mockStore.freights = [freight, ...mockStore.freights]
  if (freight.value_brl != null && freight.value_brl > 0) {
    const { ensureMockFreightRevenue } = await import("@/lib/mocks/finance-sync")
    ensureMockFreightRevenue(freight)
  }
  mockStore.freightEvents.push({
    id: generateId("evt"),
    freight_id: freight.id,
    status: freight.status,
    title: "Ordem criada",
    created_at: new Date().toISOString(),
  })
  return freight
}

export async function mockUpdateFreight(id: string, data: Partial<FreightOrder>): Promise<FreightOrder> {
  await delay(200)
  const idx = mockStore.freights.findIndex((f) => f.id === id)
  if (idx < 0) throw new Error("Frete não encontrado")
  const previous = mockStore.freights[idx]
  mockStore.freights[idx] = { ...previous, ...data, updated_at: new Date().toISOString() }
  const updated = mockStore.freights[idx]
  if (data.status !== undefined || data.truck_id !== undefined) {
    syncMockTrucksForFreight(updated, previous.truck_id)
  }
  if (updated.status === "entregue") {
    const driver = updated.driver_id
      ? mockStore.drivers.find((d) => d.id === updated.driver_id)
      : undefined
    const { ensureMockDriverCommissionExpense } = await import("@/lib/mocks/finance-sync")
    ensureMockDriverCommissionExpense(updated, driver)
  } else if (
    previous.status === "entregue" &&
    data.status !== undefined &&
    data.status !== "entregue"
  ) {
    const { DRIVER_COMMISSION_CATEGORY } = await import("@/lib/freight/driver-commission")
    const { mockFinanceEntries } = await import("@/lib/mocks/finance-sync")
    const idxCommission = mockFinanceEntries.findIndex(
      (e) =>
        e.freight_id === id &&
        e.tipo === "despesa" &&
        e.categoria === DRIVER_COMMISSION_CATEGORY,
    )
    if (idxCommission >= 0) mockFinanceEntries.splice(idxCommission, 1)
  }
  return updated
}

export async function mockAdvanceFreightStatus(id: string): Promise<FreightOrder> {
  const freight = mockStore.freights.find((f) => f.id === id)
  if (!freight) throw new Error("Frete não encontrado")
  const next = nextFreightStatus(freight.status)
  if (!next) throw new Error("Status final já atingido")
  return mockUpdateFreightStatus(id, next)
}

export async function mockStartFreightTrip(
  id: string,
  data: {
    km_inicial: number
    check_docs: boolean
    check_veiculo: boolean
    check_carga: boolean
  },
): Promise<FreightOrder> {
  await delay(200)
  const freight = mockStore.freights.find((f) => f.id === id)
  if (!freight) throw new Error("Frete não encontrado")
  if (freight.km_inicial != null) {
    throw new ApiError(409, "Viagem já iniciada para este frete")
  }
  if (!(data.check_docs && data.check_veiculo && data.check_carga)) {
    throw new ApiError(422, "Todos os checks devem ser confirmados")
  }
  if (!(data.km_inicial > 0)) {
    throw new ApiError(422, "KM inicial deve ser maior que zero")
  }
  if (freight.truck_id) {
    const truck = mockStore.trucks.find((t) => t.id === freight.truck_id)
    if (truck && data.km_inicial < truck.mileage_km) {
      throw new ApiError(
        400,
        `KM inicial (${data.km_inicial}) não pode ser menor que o KM do caminhão (${truck.mileage_km})`,
      )
    }
  }
  const now = new Date().toISOString()
  const updated = await mockUpdateFreight(id, {
    km_inicial: data.km_inicial,
    check_docs: data.check_docs,
    check_veiculo: data.check_veiculo,
    check_carga: data.check_carga,
    km_inicial_registrado_em: now,
  })
  if (updated.truck_id) {
    const tIdx = mockStore.trucks.findIndex((t) => t.id === updated.truck_id)
    if (tIdx >= 0) {
      const truck = mockStore.trucks[tIdx]
      if (truck.status !== "em_manutencao" && truck.status !== "inativo") {
        mockStore.trucks[tIdx] = {
          ...truck,
          status: "em_viagem",
          mileage_km: Math.max(truck.mileage_km, data.km_inicial),
        }
      }
    }
  }
  mockStore.freightEvents.push({
    id: generateId("evt"),
    freight_id: id,
    status: updated.status,
    title: `Viagem iniciada — KM ${data.km_inicial}`,
    created_at: now,
  })
  return updated
}

export async function mockEndFreightOdometer(
  id: string,
  data: { km_final: number },
): Promise<FreightOrder> {
  await delay(200)
  const freight = mockStore.freights.find((f) => f.id === id)
  if (!freight) throw new Error("Frete não encontrado")
  if (freight.km_inicial == null) {
    throw new ApiError(400, "Registre o KM inicial antes do KM final")
  }
  if (!(data.km_final > 0)) {
    throw new ApiError(422, "KM final deve ser maior que zero")
  }
  if (data.km_final < freight.km_inicial) {
    throw new ApiError(
      400,
      `KM final (${data.km_final}) não pode ser menor que o KM inicial (${freight.km_inicial})`,
    )
  }
  const now = new Date().toISOString()
  const updated = await mockUpdateFreight(id, {
    km_final: data.km_final,
    km_final_registrado_em: now,
  })
  if (updated.truck_id) {
    const tIdx = mockStore.trucks.findIndex((t) => t.id === updated.truck_id)
    if (tIdx >= 0) {
      const truck = mockStore.trucks[tIdx]
      mockStore.trucks[tIdx] = {
        ...truck,
        mileage_km: Math.max(truck.mileage_km, data.km_final),
      }
    }
  }
  mockStore.freightEvents.push({
    id: generateId("evt"),
    freight_id: id,
    status: updated.status,
    title: `KM final registrado — ${data.km_final}`,
    created_at: now,
  })
  return updated
}

export async function mockUpdateFreightStatus(id: string, status: FreightStatus): Promise<FreightOrder> {
  const updated = await mockUpdateFreight(id, { status })
  mockStore.freightEvents.push({
    id: generateId("evt"),
    freight_id: id,
    status,
    title: `Status: ${status}`,
    created_at: new Date().toISOString(),
  })
  return updated
}

export async function mockListFreightEvents(freightId: string): Promise<FreightEvent[]> {
  await delay(100)
  return mockStore.freightEvents.filter((e) => e.freight_id === freightId)
}

export async function mockFreightOccurrences(freightId: string): Promise<FreightOccurrence[]> {
  await delay(100)
  return mockStore.occurrences.filter((o) => o.freight_id === freightId)
}

export async function mockAddOccurrence(
  freightId: string,
  type: string,
  description: string,
): Promise<FreightOccurrence> {
  await delay(200)
  const { formatOccurrenceObservation } = await import("@/lib/freight/occurrences")
  const occ: FreightOccurrence = {
    id: generateId("occ"),
    freight_id: freightId,
    type,
    description,
    created_at: new Date().toISOString(),
  }
  mockStore.occurrences.push(occ)
  const { mockTrackingUpdates } = await import("@/lib/mocks/tracking-data")
  mockTrackingUpdates.push({
    id: occ.id,
    freight_id: freightId,
    status: "em_transito",
    observacao: formatOccurrenceObservation(type, description),
    evento_at: occ.created_at,
    created_at: occ.created_at,
  })
  return occ
}

export async function mockCustomers() {
  await delay(100)
  return mockStore.customers
}

export async function mockListClients(search?: string) {
  await delay(100)
  let items = mockStore.customers
  if (search?.trim()) {
    const q = search.trim().toLowerCase()
    items = items.filter((c) => (c.name ?? "").toLowerCase().includes(q))
  }
  return items
}

export async function mockCreateClient(data: {
  nome: string
  cpf_cnpj?: string
  email?: string
  telefone?: string
}) {
  await delay(200)
  const { generateProvisionalCnpj } = await import("@/lib/format/numbers")
  const doc = data.cpf_cnpj ?? generateProvisionalCnpj(data.nome)
  const customer = {
    id: generateId("cli"),
    tenant_id: DEMO_TENANT.id,
    name: data.nome,
    nome: data.nome,
    document: doc,
    cpf_cnpj: doc,
    email: data.email,
    phone: data.telefone,
    telefone: data.telefone,
  }
  mockStore.customers = [customer, ...mockStore.customers]
  return customer
}

export async function mockGetFreightCosts(freightId: string) {
  await delay(100)
  return mockStore.freightCosts.filter((c) => c.freight_id === freightId)
}

export async function mockGetFreightsCostsSummary(
  ids: string[],
): Promise<Record<string, number>> {
  await delay(100)
  const map: Record<string, number> = {}
  for (const id of ids) {
    const total = mockStore.freightCosts
      .filter((c) => c.freight_id === id)
      .reduce((s, c) => s + c.valor, 0)
    if (total > 0) map[id] = total
  }
  return map
}

export async function mockRegisterFuelRefill(data: {
  freight_id: string
  driver_id?: string
  litros: number
  valor_total: number
  km_atual?: number
  posto?: string
  cidade?: string
  estado?: string
  observacoes?: string
  admin_override?: boolean
}) {
  await delay(200)
  const freight = mockStore.freights.find((f) => f.id === data.freight_id)
  if (!freight) throw new Error("Frete não encontrado")
  if (!data.admin_override && !isFreightOpenForFuel(freight.status)) {
    throw new Error("Não é possível abastecer frete já concluído ou cancelado")
  }
  const driverId = data.driver_id ?? freight.driver_id
  if (!driverId) throw new Error("Frete sem motorista vinculado")
  if (!data.admin_override && freight.driver_id !== driverId) {
    throw new Error("Somente o motorista vinculado a este frete pode registrar abastecimento")
  }
  if (!data.admin_override && !canDriverRefuelFreight(freight, driverId)) {
    throw new Error("Abastecimento não permitido para este frete")
  }

  if (freight.truck_id && data.km_atual != null) {
    const truckIdx = mockStore.trucks.findIndex((t) => t.id === freight.truck_id)
    if (truckIdx >= 0) {
      const current = mockStore.trucks[truckIdx].mileage_km
      if (data.km_atual < current) {
        throw new Error(
          `A quilometragem (${data.km_atual} km) não pode ser menor que a da frota (${current} km)`,
        )
      }
      mockStore.trucks[truckIdx] = {
        ...mockStore.trucks[truckIdx],
        mileage_km: data.km_atual,
      }
    }
  }

  const costId = generateId("cost")
  const driver = mockStore.drivers.find((d) => d.id === driverId)
  const refill = {
    id: generateId("fuel"),
    freight_id: data.freight_id,
    driver_id: driverId,
    driver_name: driver?.name ?? null,
    truck_id: freight?.truck_id ?? null,
    litros: data.litros,
    valor_total: data.valor_total,
    valor_litro: data.valor_total / data.litros,
    km_atual: data.km_atual ?? null,
    posto: data.posto ?? null,
    cidade: data.cidade ?? null,
    estado: data.estado ?? null,
    freight_cost_id: costId,
    created_at: new Date().toISOString(),
  }
  mockStore.fuelRefills = [refill, ...(mockStore.fuelRefills ?? [])]
  const { addMockFuelExpense } = await import("@/lib/mocks/finance-sync")
  addMockFuelExpense(refill, data.posto ?? "Abastecimento")
  mockStore.freightCosts = [
    {
      id: costId,
      freight_id: data.freight_id,
      tipo: "combustivel",
      valor: data.valor_total,
      litros: data.litros,
      descricao: data.posto ?? "Abastecimento",
      created_at: refill.created_at,
    },
    ...mockStore.freightCosts,
  ]
  return refill
}

export async function mockListFuelRefills(
  page = 1,
  size = 100,
  freightId?: string,
  driverId?: string,
) {
  await delay(100)
  let items = mockStore.fuelRefills ?? []
  if (freightId) items = items.filter((r) => r.freight_id === freightId)
  if (driverId) items = items.filter((r) => r.driver_id === driverId)
  const start = (page - 1) * size
  const slice = items.slice(start, start + size)
  return {
    items: slice,
    total: items.length,
    page,
    page_size: size,
    pages: Math.max(1, Math.ceil(items.length / size)),
  }
}

export async function mockUpdateFuelRefill(
  id: string,
  data: {
    litros?: number
    valor_total?: number
    km_atual?: number
    posto?: string
    cidade?: string
    observacoes?: string
  },
) {
  await delay(150)
  const refills = mockStore.fuelRefills ?? []
  const idx = refills.findIndex((r) => r.id === id)
  if (idx < 0) throw new ApiError(404, "Abastecimento não encontrado")
  refills[idx] = { ...refills[idx], ...data }
  mockStore.fuelRefills = refills
  return refills[idx]
}

export async function mockDeleteFuelRefill(id: string) {
  await delay(150)
  mockStore.fuelRefills = (mockStore.fuelRefills ?? []).filter((r) => r.id !== id)
}

export async function mockDeleteFreight(id: string) {
  await delay(150)
  mockStore.freights = mockStore.freights.filter((f) => f.id !== id)
}

export async function mockAddFreightCost(
  freightId: string,
  data: { tipo: string; valor: number; litros?: number; descricao?: string },
) {
  await delay(200)
  const cost = {
    id: generateId("cost"),
    freight_id: freightId,
    tipo: data.tipo,
    valor: data.valor,
    litros: data.litros ?? null,
    descricao: data.descricao ?? null,
    created_at: new Date().toISOString(),
  }
  mockStore.freightCosts = [cost, ...mockStore.freightCosts]
  return cost
}

export async function mockRegisterTenant(input: {
  tenant_name: string
  email: string
  password: string
  admin_name: string
}): Promise<{ tokens: AuthTokens; user: AuthUser }> {
  await delay(400)
  void input
  return mockLogin("admin@demo.tm", "demo1234")
}

export async function mockCreateUser(input: CreateUserInput): Promise<UserRead> {
  await delay(300)
  const email = input.email.trim().toLowerCase()
  if (mockStore.users[email]) {
    throw new ApiError(409, "E-mail já cadastrado")
  }

  const id = generateId("user")
  const now = new Date().toISOString()
  const nome = input.nome.trim()

  mockStore.users[email] = {
    id,
    email,
    name: nome,
    role: "motorista",
    tenant_id: DEMO_TENANT.id,
    branch_id: DEMO_BRANCHES[0]?.id ?? null,
    driver_id: input.driver_id ?? null,
    permissions: [],
    password: input.password,
    must_change_password: true,
  }

  return {
    id,
    nome,
    email,
    role: "motorista",
    is_active: input.is_active ?? true,
    created_at: now,
    updated_at: now,
  }
}

export async function mockDeleteUser(userId: string): Promise<void> {
  await delay(200)
  const entry = Object.entries(mockStore.users).find(([, u]) => u.id === userId)
  if (!entry) throw new ApiError(404, "Usuário não encontrado")
  delete mockStore.users[entry[0]]
}

export async function mockListDriverDocuments(driverId: string): Promise<import("@/types").DriverDocument[]> {
  await delay(100)
  return mockStore.driverDocuments.filter((d) => d.driver_id === driverId)
}

export async function mockUploadDriverDocument(
  driverId: string,
  file: File,
  documentType: import("@/types").DriverDocumentType,
  label?: string,
): Promise<import("@/types").DriverDocument> {
  await delay(300)
  const id = generateId("doc")
  const doc: import("@/types").DriverDocument = {
    id,
    driver_id: driverId,
    type: documentType,
    label: label ?? null,
    filename: file.name,
    content_type: file.type || "application/octet-stream",
    file_size: file.size,
    download_path: `/drivers/${driverId}/documents/${id}/file`,
    created_at: new Date().toISOString(),
  }
  mockStore.driverDocuments = [doc, ...mockStore.driverDocuments]
  return doc
}

export async function mockDeleteDriverDocument(driverId: string, documentId: string): Promise<void> {
  await delay(200)
  mockStore.driverDocuments = mockStore.driverDocuments.filter(
    (d) => !(d.id === documentId && d.driver_id === driverId),
  )
}

const mockBlobCache = new Map<string, string>()

export async function mockDriverDocumentBlobUrl(
  driverId: string,
  downloadPath: string,
): Promise<string> {
  await delay(100)
  const cached = mockBlobCache.get(downloadPath)
  if (cached) return cached
  const url = "data:image/svg+xml," + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120"><rect fill="#e2e8f0" width="200" height="120"/><text x="50%" y="50%" text-anchor="middle" fill="#64748b" font-size="12">Mock doc</text></svg>`,
  )
  mockBlobCache.set(downloadPath, url)
  return url
}
