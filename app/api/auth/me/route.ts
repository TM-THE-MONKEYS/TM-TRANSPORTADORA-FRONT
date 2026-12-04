import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  backendApiBase,
  clearAuthCookies,
  setAuthCookies,
} from "@/lib/auth/session-cookies"
import { refreshSession } from "@/lib/auth/refresh-session"
import { normalizeAuthUser } from "@/lib/api/adapters/auth"
import { shouldUseMocks } from "@/lib/api/config"
import { mockMe } from "@/lib/mocks/auth"

function unavailable(): NextResponse {
  return NextResponse.json(
    { error: "Serviço temporariamente indisponível. Tente novamente." },
    { status: 503 },
  )
}

function expired(): NextResponse {
  const out = NextResponse.json({ error: "Sessão expirada" }, { status: 401 })
  clearAuthCookies(out)
  return out
}

/** Resposta do /auth/me no backend; null em falha de rede. */
async function fetchMe(base: string, access: string): Promise<Response | null> {
  try {
    return await fetch(`${base}/api/v1/auth/me`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${access}` },
      cache: "no-store",
    })
  } catch {
    return null
  }
}

async function meResponse(res: Response | null): Promise<NextResponse> {
  if (res?.ok) return NextResponse.json(normalizeAuthUser(await res.json()))
  if (res?.status === 401) return expired()
  if (res?.status === 403) {
    return NextResponse.json({ error: "Sessão inválida" }, { status: 403 })
  }
  return unavailable()
}

export async function GET() {
  const jar = await cookies()
  const access = jar.get(ACCESS_COOKIE)?.value
  const refresh = jar.get(REFRESH_COOKIE)?.value
  if (!access && !refresh) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
  }

  if (shouldUseMocks()) {
    try {
      const user = await mockMe(access ?? "")
      return NextResponse.json(normalizeAuthUser(user))
    } catch {
      const out = NextResponse.json({ error: "Sessão inválida" }, { status: 401 })
      clearAuthCookies(out)
      return out
    }
  }

  const base = backendApiBase()
  if (!base) {
    return NextResponse.json({ error: "API não configurada" }, { status: 500 })
  }

  const current = access ? await fetchMe(base, access) : null
  const needsRefresh = !access || current?.status === 401
  if (!needsRefresh || !refresh) return meResponse(current)

  const rotated = await refreshSession(refresh)
  if (rotated.kind === "invalid") return expired()
  if (rotated.kind === "unavailable") return unavailable()

  // O user do refresh não traz must_change_password: consultar /me de novo.
  const res = await fetchMe(base, rotated.access)
  const out = await meResponse(res)
  if (res?.status !== 401) setAuthCookies(out, rotated.access, rotated.refresh)
  return out
}

/** Rotaciona access via refresh httpOnly. */
export async function POST() {
  const jar = await cookies()
  const refresh = jar.get(REFRESH_COOKIE)?.value
  if (!refresh) {
    const out = NextResponse.json({ error: "Sessão expirada" }, { status: 401 })
    clearAuthCookies(out)
    return out
  }

  if (shouldUseMocks()) {
    try {
      const access = jar.get(ACCESS_COOKIE)?.value ?? refresh.replace("mock-refresh-", "mock-access-")
      const user = await mockMe(access)
      const out = NextResponse.json({ user: normalizeAuthUser(user) })
      setAuthCookies(out, access, refresh)
      return out
    } catch {
      const out = NextResponse.json({ error: "Sessão expirada" }, { status: 401 })
      clearAuthCookies(out)
      return out
    }
  }

  if (!backendApiBase()) {
    return NextResponse.json({ error: "API não configurada" }, { status: 500 })
  }

  const rotated = await refreshSession(refresh)
  if (rotated.kind === "invalid") return expired()
  if (rotated.kind === "unavailable") return unavailable()

  const out = NextResponse.json({ user: normalizeAuthUser(rotated.user as never) })
  setAuthCookies(out, rotated.access, rotated.refresh)
  return out
}
