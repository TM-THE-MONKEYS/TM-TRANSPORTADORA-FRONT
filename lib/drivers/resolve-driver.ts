import type { AuthUser, Driver } from "@/types"

/** Catálogo (`/drivers/catalog`) não traz `user_id`/`email`: aí vale `user.driver_id`. */
type DriverWithLink = Pick<Driver, "id"> & { user_id?: string | null; email?: string | null }

/** Vincula usuário autenticado ao registro de motorista (API user_id, e-mail ou id). */
export function resolveDriverIdForUser(
  user: AuthUser,
  drivers: DriverWithLink[],
): string | null {
  const extended = user as AuthUser & { driver_id?: string | null }
  if (extended.driver_id) return extended.driver_id

  const linked = drivers.find((d) => d.user_id === user.id)
  if (linked) return linked.id

  const byEmail = drivers.find(
    (d) => d.email?.toLowerCase() === user.email.toLowerCase(),
  )
  if (byEmail) return byEmail.id

  if (user.role === "motorista") {
    const byId = drivers.find((d) => d.id === user.id)
    if (byId) return byId.id
  }

  return null
}
