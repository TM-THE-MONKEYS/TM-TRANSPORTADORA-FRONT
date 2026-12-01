import { afterEach, describe, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"
import { GET } from "@/app/api/cron/health-check/route"
import { generateProvisionalPassword, passwordSchema } from "@/lib/auth/password-policy"
import { proxy } from "@/proxy"

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe("senha provisória", () => {
  it("segue a política e não usa Math.random", () => {
    const weak = vi.spyOn(Math, "random")
    const all = Array.from({ length: 500 }, generateProvisionalPassword)
    expect(all.every((p) => p.length === 10 && passwordSchema.safeParse(p).success)).toBe(true)
    expect(new Set(all).size).toBe(500)
    expect(weak).not.toHaveBeenCalled()
  })
})

describe("monitor de saúde", () => {
  const call = (authorization: string) =>
    GET(new Request("http://app.test/api/cron/health-check", { headers: { authorization } }))

  it("nega quando CRON_SECRET não está configurado", async () => {
    vi.stubEnv("CRON_SECRET", undefined)
    expect((await call("Bearer undefined")).status).toBe(401)
    vi.stubEnv("CRON_SECRET", "")
    expect((await call("Bearer ")).status).toBe(401)
  })

  it("exige o segredo correto", async () => {
    vi.stubEnv("CRON_SECRET", "segredo-de-teste")
    vi.stubEnv("NEXT_PUBLIC_API_URL", "")
    expect((await call("Bearer errado")).status).toBe(401)
    expect((await call("Bearer segredo-de-teste")).status).toBe(503)
  })

  it("o proxy libera só essa rota de cron", () => {
    const status = (path: string) => proxy(new NextRequest(`http://app.test${path}`)).status
    expect(status("/api/cron/health-check")).toBe(200)
    expect(status("/api/cron/outra")).toBe(404)
  })
})
