import {
  AlarmClock,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  CircleAlert,
  CirclePause,
  Clock,
  Fuel,
  IdCard,
  LayoutGrid,
  ListChecks,
  Package,
  PackagePlus,
  Receipt,
  Scale,
  TrendingUp,
  TriangleAlert,
  Truck,
  UserX,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react"
import type { PendingKind } from "@/lib/home/pending-items"
import type { QuickActionIcon } from "@/lib/home/quick-actions"
import type { StatIcon } from "@/lib/home/today-stats"

export const STAT_ICONS: Record<StatIcon, LucideIcon> = {
  truck: Truck,
  pause: CirclePause,
  alert: TriangleAlert,
  calendar: CalendarClock,
  package: Package,
  clock: Clock,
  late: AlarmClock,
  "user-x": UserX,
  wrench: Wrench,
  in: ArrowDownLeft,
  out: ArrowUpRight,
  overdue: CircleAlert,
  balance: Scale,
}

/** Ícone diferente por tipo: o problema se lê pela forma e pelo texto, não só pela cor. */
export const PENDING_ICONS: Record<PendingKind, LucideIcon> = {
  trip_not_started: Clock,
  cnh_expired: IdCard,
  cnh_expiring: IdCard,
  maintenance_due: Wrench,
  maintenance_soon: Wrench,
  no_driver: UserX,
  late: AlarmClock,
  finance_overdue: CircleAlert,
  finance_due: Receipt,
}

export const QUICK_ACTION_ICONS: Record<QuickActionIcon, LucideIcon> = {
  freight: PackagePlus,
  fuel: Fuel,
  maintenance: Wrench,
  truck: Truck,
  entry: Wallet,
  cashflow: TrendingUp,
  list: ListChecks,
  module: LayoutGrid,
}
