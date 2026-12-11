"use client"

import { useEffect, useRef, useState } from "react"

/**
 * `true` a partir da primeira vez que o elemento chega perto da tela
 * (e continua `true`). Sem IntersectionObserver, considera visível.
 */
export function useInViewOnce<T extends Element>(rootMargin = "200px") {
  const ref = useRef<T | null>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    if (inView) return
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === "undefined") {
      const id = setTimeout(() => setInView(true), 0)
      return () => clearTimeout(id)
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true)
          observer.disconnect()
        }
      },
      { rootMargin },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [inView, rootMargin])

  return { ref, inView }
}
