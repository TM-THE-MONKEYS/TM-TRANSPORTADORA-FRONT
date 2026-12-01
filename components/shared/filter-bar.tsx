"use client"

import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CompetenciaNavigator } from "@/components/shared/competencia-navigator"
import { ListSearchField } from "@/components/shared/list-search-field"
import { cn } from "@/lib/utils"

type FilterBarProps = {
  competencia?: {
    mes: number
    ano: number
    onShift: (delta: number) => void
    nextDisabled: boolean
  }
  search?: { value: string; onChange: (value: string) => void; placeholder: string }
  activeCount: number
  onClear: () => void
  /** Selects (`OperationFilters`, `EntityFilterSelect`). */
  children?: React.ReactNode
  /** `StatusFilterChips`. */
  chips?: React.ReactNode
  /** Dentro de um painel `glass`: sem desfoque aninhado. */
  nested?: boolean
  className?: string
}

/** Barra de filtros única das listagens. Só apresentação: o estado fica na tela. */
export function FilterBar({
  competencia,
  search,
  activeCount,
  onClear,
  children,
  chips,
  nested = false,
  className,
}: FilterBarProps) {
  return (
    <section aria-label="Filtros" className={cn(nested ? "glass-subtle" : "glass", "space-y-3 p-3 sm:p-4", className)}>
      <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
        {competencia && (
          <CompetenciaNavigator
            mes={competencia.mes}
            ano={competencia.ano}
            onPrevious={() => competencia.onShift(-1)}
            onNext={() => competencia.onShift(1)}
            nextDisabled={competencia.nextDisabled}
            className="col-span-2"
          />
        )}
        {search && (
          <ListSearchField {...search} className="col-span-2 min-w-0 sm:min-w-56 sm:flex-1" />
        )}
        {children}
        {activeCount > 0 && (
          <Button type="button" variant="ghost" className="text-muted-foreground" onClick={onClear}>
            <X aria-hidden />
            Limpar ({activeCount})
          </Button>
        )}
      </div>
      {chips}
    </section>
  )
}
