import { expect, it, vi } from "vitest"
import { listAllFinanceEntries } from "@/lib/api/services/finance"

vi.stubEnv("NEXT_PUBLIC_API_URL", "http://backend.invalid")
vi.stubEnv("NEXT_PUBLIC_USE_MOCKS", "false")

let respond: (path: string) => unknown
vi.mock("@/lib/api/client", () => ({ apiRequest: (path: string) => respond(path) }))

const entry = (id: number) => ({
  id: String(id),
  data_vencimento: "2026-12-10",
  created_at: "2026-12-10T12:00:00Z",
})

function backendWith(total: number) {
  const paths: string[] = []
  respond = (path) => {
    paths.push(path)
    const q = new URLSearchParams(path.split("?")[1])
    const [page, size] = [Number(q.get("page")), Number(q.get("size"))]
    const all = Array.from({ length: total }, (_, i) => entry(i))
    const items = all.slice((page - 1) * size, page * size)
    return Promise.resolve({ items, total, page, pages: Math.ceil(total / size) })
  }
  return paths
}

const load = () => listAllFinanceEntries({ mes: 12, ano: 2026 }, "t1", "d1")

it.each([0, 1, 85, 100, 101, 250])("traz os %s lançamentos do mês, sem repetir", async (n) => {
  backendWith(n)
  const ids = (await load()).map((e) => e.id)
  expect(ids).toHaveLength(n)
  expect(new Set(ids).size).toBe(n)
})

it("repassa competência, caminhão e motorista em todas as páginas", async () => {
  const paths = backendWith(150)
  await load()
  expect(paths).toHaveLength(2)
  for (const p of paths) {
    expect(p).toContain("competencia_mes=12")
    expect(p).toContain("truck_id=t1")
    expect(p).toContain("driver_id=d1")
  }
})

it("falha na segunda página propaga, em vez de exibir mês parcial", async () => {
  backendWith(150)
  const ok = respond
  respond = (p) => (p.includes("page=2") ? Promise.reject(new Error("503")) : ok(p))
  await expect(load()).rejects.toThrow("503")
})

it("busca por vencimento pede só pendente e vencido, uma página de 100 cada", async () => {
  const paths = backendWith(3)
  const { listFinanceEntriesByDueDate } = await import("@/lib/api/services/finance")
  const res = await listFinanceEntriesByDueDate("2026-09-11", "2026-12-17")
  expect(paths).toHaveLength(2)
  const queries = paths.map((p) => {
    expect(p.startsWith("/finance?")).toBe(true)
    return Object.fromEntries(new URLSearchParams(p.split("?")[1]))
  })
  expect(queries.map((q) => q.status).sort()).toEqual(["pendente", "vencido"])
  for (const q of queries) {
    expect(q).toMatchObject({ page: "1", size: "100", vencimento_from: "2026-09-11", vencimento_to: "2026-12-17" })
  }
  expect(res.items).toHaveLength(6)
  expect(res.total).toBe(6)
})

it("busca por vencimento soma os totais do back: total > itens quando cortou", async () => {
  backendWith(130)
  const { listFinanceEntriesByDueDate } = await import("@/lib/api/services/finance")
  const res = await listFinanceEntriesByDueDate("2026-09-11", "2026-12-17")
  expect(res.items).toHaveLength(200)
  expect(res.total).toBe(260)
})
