"use client"

import { useCallback, useRef, useState } from "react"

/** Executa uma ação por vez: impede envio duplicado por clique repetido. */
export function usePendingAction() {
  const running = useRef(false)
  const [pending, setPending] = useState(false)

  const run = useCallback(async (action: () => unknown) => {
    if (running.current) return
    running.current = true
    setPending(true)
    try {
      await action()
    } finally {
      running.current = false
      setPending(false)
    }
  }, [])

  return { pending, run }
}
