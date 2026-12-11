import { beforeEach, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api/errors"
import { listDriverCatalog } from "@/lib/api/services/drivers"

vi.stubEnv("NEXT_PUBLIC_API_URL", "http://backend.invalid")
vi.stubEnv("NEXT_PUBLIC_USE_MOCKS", "false")

let respond: (path: string) => unknown
let paths: string[] = []
vi.mock("@/lib/api/client", () => ({
  apiRequest: (path: string) => {
    paths.push(path)
    return respond(path)
  },
}))

const legacyPage = {
  items: [{ id: "d1", name: "Ana", commission_pct: 10, cpf: "00000000000", cnh_number: "123" }],
  total: 1,
  page: 1,
  pages: 1,
}

beforeEach(() => {
  paths = []
})

it("usa GET /drivers/catalog e devolve só id, nome e comissão", async () => {
  respond = () => Promise.resolve([{ id: "d1", name: "Ana", commission_pct: null }])
  expect(await listDriverCatalog()).toEqual([{ id: "d1", name: "Ana", commission_pct: undefined }])
  expect(paths).toEqual(["/drivers/catalog"])
})

it.each([404, 422])("back sem catálogo (%s): cai na lista antiga sem repassar CPF/CNH", async (status) => {
  respond = (p) =>
    p === "/drivers/catalog" ? Promise.reject(new ApiError(status, "x")) : Promise.resolve(legacyPage)
  expect(await listDriverCatalog()).toEqual([{ id: "d1", name: "Ana", commission_pct: 10 }])
  expect(paths[1]).toMatch(/^\/drivers\?page=1&size=100/)
})

it("403 (ou outro erro) propaga: não tenta GET /drivers", async () => {
  respond = () => Promise.reject(new ApiError(403, "Sem permissão"))
  await expect(listDriverCatalog()).rejects.toMatchObject({ status: 403 })
  expect(paths).toEqual(["/drivers/catalog"])
})
