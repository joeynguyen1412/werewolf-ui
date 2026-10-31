import type { Lang } from "@/lib/i18n"

// One sample dashboard, drawn twice on the homepage: as six blocks that fly through the first screens and settle
// into the "after" screen, and as the "before" page (public/demo/dashboard-before.html), written without the system.
// Both read these numbers, so the comparison is always the same app with the same data.

/** The canvas the static "after" screen is drawn on when it can't fly (phones, reduced motion). */
export const DASHBOARD_CANVAS = { width: 1280, height: 800 } as const

/** The six blocks, in the order they sit in the fan (left to right). */
export const DASHBOARD_BLOCKS = ["stats", "revenue", "orders", "goal", "activity", "calendar"] as const
export type DashboardBlockId = (typeof DASHBOARD_BLOCKS)[number]

export type DashboardStat = {
  id: "revenue" | "customers" | "order"
  value: number
  currency: boolean
  /** Change against last month, in percent. */
  change: number
  trend: "up" | "down"
}

export const DASHBOARD_STATS: DashboardStat[] = [
  { id: "revenue", value: 48210, currency: true, change: 12.4, trend: "up" },
  { id: "customers", value: 1284, currency: false, change: 3.1, trend: "up" },
  { id: "order", value: 37.5, currency: true, change: 0.8, trend: "down" },
]

/** Daily revenue for the last 30 days, in dollars. */
export const DASHBOARD_REVENUE = [
  1210, 1180, 1320, 1290, 1250, 1380, 1460, 1420, 1390, 1510, 1480, 1440, 1560, 1620, 1580, 1540, 1650, 1700, 1660,
  1750, 1820, 1780, 1740, 1860, 1930, 1890, 1960, 2040, 2010, 2120,
]

export type OrderStatus = "paid" | "due" | "refunded"

export const DASHBOARD_ORDERS: { name: string; status: OrderStatus; amount: number }[] = [
  { name: "Linh Tran", status: "paid", amount: 129 },
  { name: "Marcus Lee", status: "due", amount: 64.5 },
  { name: "Ana Ruiz", status: "paid", amount: 310 },
  { name: "Kenji Mori", status: "refunded", amount: 22 },
  { name: "Hoa Pham", status: "paid", amount: 88.2 },
]

/** Share of the monthly revenue target reached, in percent. */
export const DASHBOARD_GOAL = 72

export type ActivityKind = "deal" | "invite" | "export" | "refund"

export const DASHBOARD_ACTIVITY: { name: string; kind: ActivityKind; minutes: number }[] = [
  { name: "Linh Tran", kind: "deal", minutes: 2 },
  { name: "Marcus Lee", kind: "invite", minutes: 18 },
  { name: "Ana Ruiz", kind: "export", minutes: 64 },
  { name: "Kenji Mori", kind: "refund", minutes: 190 },
]

export type CalendarEventKind = "review" | "call" | "design" | "release"

/** The events under the calendar, in the order of the day. */
export const DASHBOARD_EVENTS: { kind: CalendarEventKind; time: string }[] = [
  { kind: "review", time: "14:00" },
  { kind: "call", time: "15:30" },
  { kind: "design", time: "16:30" },
  { kind: "release", time: "18:00" },
]

/** The month on the calendar block and the picked day in it. */
export const DASHBOARD_MONTH = new Date(2026, 10, 1)
export const DASHBOARD_TODAY = new Date(2026, 10, 12)

const LOCALES: Record<Lang, string> = { en: "en-US", vi: "vi-VN" }

export function formatMoney(lang: Lang, value: number) {
  return new Intl.NumberFormat(LOCALES[lang], {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).format(value)
}

export function formatNumber(lang: Lang, value: number) {
  return new Intl.NumberFormat(LOCALES[lang]).format(value)
}

export function formatPercent(lang: Lang, value: number) {
  return `${new Intl.NumberFormat(LOCALES[lang], { maximumFractionDigits: 1 }).format(value)}%`
}
