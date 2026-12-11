import { afterEach, describe, expect, it, vi } from "vitest"
import { mockFlagErrorForProduction } from "./mock-guard"

describe("mockFlagErrorForProduction", () => {
  it("produção com a flag ligada: erro claro", () => {
    expect(mockFlagErrorForProduction({ NODE_ENV: "production", NEXT_PUBLIC_USE_MOCKS: "true" })).toMatch(
      /NEXT_PUBLIC_USE_MOCKS=true não é aceito/,
    )
  })
  it("dev com a flag, ou produção sem ela: ok", () => {
    expect(mockFlagErrorForProduction({ NODE_ENV: "development", NEXT_PUBLIC_USE_MOCKS: "true" })).toBeNull()
    expect(mockFlagErrorForProduction({ NODE_ENV: "production", NEXT_PUBLIC_USE_MOCKS: "false" })).toBeNull()
    expect(mockFlagErrorForProduction({ NODE_ENV: "production" })).toBeNull()
  })
})

describe("shouldUseMocks", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })
  async function load() {
    vi.resetModules()
    return (await import("./config")).shouldUseMocks
  }
  it("ignora NEXT_PUBLIC_USE_MOCKS=true em produção", async () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("NEXT_PUBLIC_USE_MOCKS", "true")
    expect((await load())()).toBe(false)
  })
  it("respeita a flag em dev (screenshots e demo local)", async () => {
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("NEXT_PUBLIC_USE_MOCKS", "true")
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://127.0.0.1:8000")
    expect((await load())()).toBe(true)
  })
})
