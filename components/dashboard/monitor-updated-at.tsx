"use client"

import { useEffect, useState } from "react"
import { formatDistanceToNowStrict } from "date-fns"
import { ptBR } from "date-fns/locale"
import { RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])
  return now
}

/** "Atualizado há X" (último sucesso) + botão para atualizar agora. */
export function MonitorUpdatedAt({
  lastUpdated,
  isValidating,
  onRefresh,
}: {
  lastUpdated: Date | null
  isValidating: boolean
  onRefresh: () => void
}) {
  const now = useNow(15_000)
  const seconds = lastUpdated ? (now - lastUpdated.getTime()) / 1000 : null
  const label =
    seconds == null
      ? "Atualizando…"
      : seconds < 30
        ? "Atualizado agora"
        : `Atualizado há ${formatDistanceToNowStrict(lastUpdated!, { locale: ptBR })}`

  return (
    <div className="flex items-center gap-1 text-xs text-muted-foreground">
      <span>{label}</span>
      <Button
        variant="ghost"
        size="icon"
        className="h-9 w-9"
        onClick={onRefresh}
        disabled={isValidating}
        aria-label="Atualizar agora"
      >
        <RefreshCw className={cn(isValidating && "animate-spin motion-reduce:animate-none")} aria-hidden />
      </Button>
    </div>
  )
}
