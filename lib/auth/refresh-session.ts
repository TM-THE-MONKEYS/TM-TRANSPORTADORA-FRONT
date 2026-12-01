import { backendApiBase } from "@/lib/auth/session-cookies"

export type RefreshResult =
  | { kind: "ok"; access: string; refresh: string; user: Record<string, unknown> }
  /** Backend recusou o token: a sessão acabou e os cookies podem ser apagados. */
  | { kind: "invalid" }
  /** Falha passageira (rede, 5xx, 429): nunca apagar cookies. */
  | { kind: "unavailable" }

/** Requisições que saíram do browser antes do novo cookie reutilizam o mesmo resultado. */
const REUSE_MS = 10_000
const recent = new Map<string, Promise<RefreshResult>>()

async function requestRefresh(refresh: string): Promise<RefreshResult> {
  const base = backendApiBase()
  if (!base) return { kind: "unavailable" }
  try {
    const res = await fetch(`${base}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refresh_token: refresh }),
      cache: "no-store",
    })
    if (res.status === 401) return { kind: "invalid" }
    if (!res.ok) return { kind: "unavailable" }
    const data = (await res.json()) as {
      tokens: { access_token: string; refresh_token: string }
      user: Record<string, unknown>
    }
    return {
      kind: "ok",
      access: data.tokens.access_token,
      refresh: data.tokens.refresh_token,
      user: data.user,
    }
  } catch {
    return { kind: "unavailable" }
  }
}

/**
 * Único ponto que rotaciona a sessão. Deduplica dentro da instância; entre
 * instâncias, quem cobre é a tolerância de rotação do backend.
 */
export function refreshSession(refresh: string): Promise<RefreshResult> {
  const current = recent.get(refresh)
  if (current) return current

  const pending = requestRefresh(refresh).then((result) => {
    if (result.kind === "ok") {
      setTimeout(() => recent.delete(refresh), REUSE_MS)
    } else {
      recent.delete(refresh)
    }
    return result
  })
  recent.set(refresh, pending)
  return pending
}
