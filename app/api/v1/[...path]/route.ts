import { cookies } from "next/headers"
import { NextRequest, NextResponse } from "next/server"
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  backendApiBase,
  clearAuthCookies,
  setAuthCookies,
} from "@/lib/auth/session-cookies"
import { refreshSession } from "@/lib/auth/refresh-session"

export const runtime = "nodejs"

type RouteCtx = { params: Promise<{ path: string[] }> }

function unavailable(): NextResponse {
  return NextResponse.json(
    { detail: "Serviço temporariamente indisponível. Tente novamente." },
    { status: 503 },
  )
}

async function proxy(request: NextRequest, ctx: RouteCtx): Promise<NextResponse> {
  const base = backendApiBase()
  if (!base) {
    return NextResponse.json({ detail: "API não configurada" }, { status: 500 })
  }

  const { path } = await ctx.params
  const suffix = path.join("/")
  const search = request.nextUrl.search
  const target = `${base}/api/v1/${suffix}${search}`

  const jar = await cookies()
  const access = jar.get(ACCESS_COOKIE)?.value ?? null
  const refresh = jar.get(REFRESH_COOKIE)?.value ?? null

  const headers = new Headers()
  const accept = request.headers.get("Accept")
  const contentType = request.headers.get("Content-Type")
  if (accept) headers.set("Accept", accept)
  else headers.set("Accept", "application/json")
  if (contentType) headers.set("Content-Type", contentType)

  const method = request.method.toUpperCase()
  const hasBody = !["GET", "HEAD"].includes(method)
  const body = hasBody ? await request.arrayBuffer() : undefined

  async function forward(token: string | null): Promise<Response> {
    const h = new Headers(headers)
    if (token) h.set("Authorization", `Bearer ${token}`)
    return fetch(target, {
      method,
      headers: h,
      body: body && body.byteLength > 0 ? body : undefined,
      cache: "no-store",
    })
  }

  let upstream = await forward(access)

  // Uma tentativa de refresh se access expirou.
  if (upstream.status === 401 && refresh) {
    const rotated = await refreshSession(refresh)
    if (rotated.kind === "unavailable") return unavailable()
    if (rotated.kind === "ok") {
      let out: NextResponse
      try {
        upstream = await forward(rotated.access)
        out = new NextResponse(upstream.body, {
          status: upstream.status,
          headers: filterResponseHeaders(upstream.headers),
        })
      } catch {
        // O token já rotacionou: sem gravar o novo, a sessão se perderia.
        out = unavailable()
      }
      setAuthCookies(out, rotated.access, rotated.refresh)
      return out
    }
    const out = new NextResponse(upstream.body, {
      status: upstream.status,
      headers: filterResponseHeaders(upstream.headers),
    })
    clearAuthCookies(out)
    return out
  }

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: filterResponseHeaders(upstream.headers),
  })
}

function filterResponseHeaders(src: Headers): Headers {
  const out = new Headers()
  const pass = ["content-type", "content-disposition", "cache-control"]
  for (const key of pass) {
    const v = src.get(key)
    if (v) out.set(key, v)
  }
  return out
}

export const GET = proxy
export const POST = proxy
export const PUT = proxy
export const PATCH = proxy
export const DELETE = proxy
