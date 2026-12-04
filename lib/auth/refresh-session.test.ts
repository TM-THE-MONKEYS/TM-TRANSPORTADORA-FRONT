import { NextRequest, type NextResponse } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

/** Executa as rotas reais do BFF contra um backend simulado que rotaciona o refresh. */
let jar: Record<string, string> = {}
let validAccess = new Set<string>()
let validRefresh = new Set<string>()
let rotations = 0
let refreshCalls = 0
let refreshFailure: number | "network" | null = null
let apiFailure: number | "network" | null = null

vi.mock("next/headers", () => ({
  cookies: async () => {
    const snapshot = { ...jar }
    return { get: (k: string) => (snapshot[k] ? { value: snapshot[k] } : undefined) }
  },
}))

vi.stubEnv("NEXT_PUBLIC_API_URL", "http://backend.invalid")
vi.stubEnv("NEXT_PUBLIC_USE_MOCKS", "false")

function fail(kind: number | "network"): Response {
  if (kind === "network") throw new TypeError("fetch failed")
  return new Response("{}", { status: kind })
}

async function backend(url: string, init: RequestInit = {}): Promise<Response> {
  await Promise.resolve()
  if (url.endsWith("/auth/refresh")) {
    refreshCalls++
    if (refreshFailure) return fail(refreshFailure)
    const { refresh_token } = JSON.parse(String(init.body)) as { refresh_token: string }
    if (!validRefresh.delete(refresh_token)) return new Response("{}", { status: 401 })
    rotations++
    const access = `access-novo-${rotations}`
    const refresh = `${refresh_token}+${rotations}`
    validAccess.add(access)
    validRefresh.add(refresh)
    return Response.json({
      tokens: { access_token: access, refresh_token: refresh },
      user: { id: "1", role: "motorista" },
    })
  }
  const token = new Headers(init.headers).get("authorization")?.replace("Bearer ", "") ?? ""
  if (!validAccess.has(token)) return new Response("{}", { status: 401 })
  if (apiFailure) return fail(apiFailure)
  return Response.json({ id: "1", role: "motorista", must_change_password: true })
}
vi.stubGlobal("fetch", backend)

const me = await import("@/app/api/auth/me/route")
const v1 = await import("@/app/api/v1/[...path]/route")

const callApi = () =>
  v1.GET(new NextRequest("http://app.test/api/v1/freights"), {
    params: Promise.resolve({ path: ["freights"] }),
  })

function applyCookies(res: NextResponse) {
  for (const c of res.cookies.getAll()) {
    if (c.value) jar[c.name] = c.value
    else delete jar[c.name]
  }
  return res
}

let seq = 0
let initial = ""
beforeEach(() => {
  initial = `refresh-${++seq}`
  rotations = refreshCalls = 0
  refreshFailure = apiFailure = null
  validAccess = new Set()
  validRefresh = new Set([initial])
  jar = { tmt_session: "vencido", tmt_refresh: initial }
})

const renewed = () => validRefresh.has(jar.tmt_refresh) && validAccess.has(jar.tmt_session)

describe("renovação da sessão", () => {
  it("renova numa chamada à API com access vencido", async () => {
    expect(applyCookies(await callApi()).status).toBe(200)
    expect(renewed()).toBe(true)
  })

  it("recarregar a página com access vencido mantém a sessão", async () => {
    expect(applyCookies(await me.GET()).status).toBe(200)
    expect(renewed()).toBe(true)
  })

  it("renova quando só resta o cookie de refresh", async () => {
    delete jar.tmt_session
    expect(applyCookies(await me.GET()).status).toBe(200)
    expect(renewed()).toBe(true)
  })

  it("preserva must_change_password depois de renovar", async () => {
    const user = (await (await me.GET()).json()) as { must_change_password?: boolean }
    expect(user.must_change_password).toBe(true)
  })

  it("chamadas simultâneas rotacionam uma vez só", async () => {
    const all = await Promise.all([callApi(), callApi(), me.GET(), me.POST()])
    all.forEach(applyCookies)
    expect(all.map((r) => r.status)).toEqual([200, 200, 200, 200])
    expect(refreshCalls).toBe(1)
    expect(renewed()).toBe(true)
  })

  it("não roda refresh com access válido", async () => {
    validAccess.add("vencido")
    expect((await me.GET()).status).toBe(200)
    expect(refreshCalls).toBe(0)
  })
})

describe("falha passageira não encerra a sessão", () => {
  for (const failure of [500, 503, 429, "network"] as const) {
    it(`refresh com ${failure}: 503 e cookies intactos`, async () => {
      refreshFailure = failure
      for (const call of [callApi, me.GET, me.POST]) {
        expect(applyCookies(await call()).status).toBe(503)
        expect(jar.tmt_refresh).toBe(initial)
      }
    })

    it(`API com ${failure} depois de renovar grava o token novo`, async () => {
      apiFailure = failure
      applyCookies(await callApi())
      expect(renewed()).toBe(true)
    })

    it(`/me com ${failure} responde 503 e guarda o token novo`, async () => {
      apiFailure = failure
      expect(applyCookies(await me.GET()).status).toBe(503)
      expect(renewed()).toBe(true)
    })
  }

  it("a tentativa seguinte funciona", async () => {
    refreshFailure = 503
    applyCookies(await callApi())
    refreshFailure = null
    expect(applyCookies(await callApi()).status).toBe(200)
  })
})

describe("sessão encerrada de verdade", () => {
  it("refresh recusado com 401 apaga os cookies em todas as rotas", async () => {
    for (const call of [callApi, me.GET, me.POST]) {
      jar = { tmt_session: "vencido", tmt_refresh: "revogado" }
      expect(applyCookies(await call()).status).toBe(401)
      expect(jar).toEqual({})
    }
  })

  it("sem cookies responde 401 sem chamar o backend", async () => {
    jar = {}
    expect((await me.GET()).status).toBe(401)
    expect(refreshCalls).toBe(0)
  })
})
