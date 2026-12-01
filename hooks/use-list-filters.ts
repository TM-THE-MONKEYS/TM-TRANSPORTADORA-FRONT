"use client"

import { useCallback, useState } from "react"
import { countActiveFilters, type FilterValues } from "@/lib/filters/list-filters"

const DEFAULT_PAGE_SIZE = 20

/**
 * Estado de filtros + paginação das listagens. Qualquer mudança de filtro, ou de
 * `resetKey` (ex.: competência), volta para a primeira página.
 */
export function useListFilters<T extends FilterValues>(
  initialValues: T,
  { resetKey = "", pageSize: initialSize = DEFAULT_PAGE_SIZE } = {},
) {
  const [initial] = useState(initialValues)
  const [values, setValues] = useState(initial)
  const [page, setPage] = useState(1)
  const [pageSize, setSize] = useState(initialSize)

  const [lastKey, setLastKey] = useState(resetKey)
  if (resetKey !== lastKey) {
    setLastKey(resetKey)
    setPage(1)
  }

  const set = useCallback((patch: Partial<T>) => {
    setValues((current) => ({ ...current, ...patch }))
    setPage(1)
  }, [])

  const clear = useCallback(() => {
    setValues(initial)
    setPage(1)
  }, [initial])

  const setPageSize = useCallback((size: number) => {
    setSize(size)
    setPage(1)
  }, [])

  const activeCount = countActiveFilters(values, initial)
  return {
    values,
    set,
    clear,
    activeCount,
    hasActive: activeCount > 0,
    pagination: { page, pageSize, onPageChange: setPage, onPageSizeChange: setPageSize },
  }
}
