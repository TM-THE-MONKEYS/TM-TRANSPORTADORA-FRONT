"use client"

import { useCallback, useEffect, type RefObject } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

/** `?novo=1` (ações rápidas do Início): pede para abrir o formulário de criação. */
export function useNewFormParam() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const isNew = searchParams.get("novo") === "1"

  const clear = useCallback(() => {
    const qs = new URLSearchParams(searchParams.toString())
    qs.delete("novo")
    const query = qs.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }, [searchParams, router, pathname])

  return { isNew, clear }
}

/**
 * Com `?novo=1`, rola até o formulário da página e foca o primeiro campo;
 * depois tira o parâmetro (recarregar não repete). `ready` = formulário já
 * montado com os dados de que depende.
 */
export function useFocusNewForm(ref: RefObject<HTMLElement | null>, ready: boolean) {
  const { isNew, clear } = useNewFormParam()

  useEffect(() => {
    if (!isNew || !ready || !ref.current) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ref.current.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" })
    const first = ref.current.querySelector<HTMLElement>(
      'input:not([type="hidden"]):not([disabled]), button[role="combobox"]:not([disabled]), select, textarea',
    )
    if (first) first.focus({ preventScroll: true })
    else {
      // Sem campo (ex.: nenhum frete elegível): foca o cartão, que explica o porquê.
      ref.current.tabIndex = -1
      ref.current.focus({ preventScroll: true })
    }
    clear()
  }, [isNew, ready, ref, clear])
}
