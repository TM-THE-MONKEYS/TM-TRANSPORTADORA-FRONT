"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Command } from "cmdk"
import { Search } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { useAuth } from "@/components/providers/auth-provider"
import { getAllowedNavRoutes } from "@/lib/rbac/permissions"

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const { user } = useAuth()

  const routes = useMemo(
    () => (user ? getAllowedNavRoutes(user.role, user.permissions) : []),
    [user],
  )

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Buscar (Ctrl+K)"
        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Search className="h-4 w-4" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="overflow-hidden p-0" aria-describedby={undefined}>
          <DialogTitle className="sr-only">Ir para módulo</DialogTitle>
          <Command className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground">
            <Command.Input placeholder="Ir para módulo..." className="h-12 w-full border-b px-4 text-sm outline-none" />
            <Command.List className="max-h-72 overflow-y-auto p-2">
              <Command.Empty>Nenhum resultado.</Command.Empty>
              <Command.Group heading="Módulos">
                {routes.map((r) => (
                  <Command.Item
                    key={r.href}
                    value={r.label}
                    onSelect={() => {
                      router.push(r.href)
                      setOpen(false)
                    }}
                    className="cursor-pointer rounded-md px-2 py-2 text-sm aria-selected:bg-accent"
                  >
                    {r.label}
                  </Command.Item>
                ))}
              </Command.Group>
            </Command.List>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  )
}
