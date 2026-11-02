import type { Lang } from "@/lib/i18n"

// One sample CRM screen (Kestrel CRM, the "Recently viewed" contacts), drawn twice on the homepage: as six blocks
// that fly through the first screens and settle into the "after" screen, and as the "before" page
// (public/demo/dashboard-before.html), written without the system. Both read these numbers, so the comparison is
// always the same app with the same data (Joey, 2026-11-01: the CRM follows the user's work more closely than a
// revenue dashboard).

/** The canvas the static "after" screen is drawn on when it can't fly (phones, reduced motion). */
export const DASHBOARD_CANVAS = { width: 1280, height: 800 } as const

/** The six blocks, in the order they sit in the fan (left to right). */
export const DASHBOARD_BLOCKS = ["stats", "pipeline", "contacts", "types", "owners", "followups"] as const
export type DashboardBlockId = (typeof DASHBOARD_BLOCKS)[number]

export type LeadType = "customer" | "investor" | "lead" | "analyst"
export type LeadStatus = "lead" | "contacted" | "qualified" | "proposal" | "demo"

/** Every contact in the list; the table shows the first rows. */
export const CRM_TOTAL = 30

/** The signed-in user. */
export const CRM_USER = "Miguel Torres"

export type CrmStat = {
  id: "total" | "customers" | "proposal" | "unassigned"
  value: number
  trend: "up" | "down" | "flat"
  /** Change against last week, in contacts. */
  change: number
}

export const CRM_STATS: CrmStat[] = [
  { id: "total", value: CRM_TOTAL, trend: "up", change: 4 },
  { id: "customers", value: 12, trend: "up", change: 1 },
  { id: "proposal", value: 5, trend: "flat", change: 0 },
  { id: "unassigned", value: 9, trend: "flat", change: 0 },
]

/** Contacts at each step of the pipeline, first step first. They add up to the total. */
export const CRM_PIPELINE: { status: LeadStatus; count: number }[] = [
  { status: "lead", count: 6 },
  { status: "contacted", count: 9 },
  { status: "qualified", count: 6 },
  { status: "proposal", count: 5 },
  { status: "demo", count: 4 },
]

/** Contacts by type. They add up to the total; customers match the stat above. */
export const CRM_TYPES: { type: LeadType; count: number }[] = [
  { type: "customer", count: 12 },
  { type: "investor", count: 8 },
  { type: "lead", count: 6 },
  { type: "analyst", count: 4 },
]

/** Who holds how many contacts; null is unassigned, which matches the stat above. */
export const CRM_OWNERS: { name: string | null; count: number }[] = [
  { name: CRM_USER, count: 10 },
  { name: "Lan Pham", count: 7 },
  { name: "Sam Rivera", count: 4 },
  { name: null, count: 9 },
]

export type CrmContact = {
  name: string
  /** null shows the "No domain" label. */
  domain: string | null
  type: LeadType
  status: LeadStatus
  /** null is unassigned. */
  owner: string | null
  important: boolean
}

/** The rows on screen, in order: the first CRM screen's rows, with two of them handed to the team. */
export const CRM_CONTACTS: CrmContact[] = [
  { name: "Kestrel", domain: "kestrel.app", type: "customer", status: "contacted", owner: CRM_USER, important: true },
  { name: "Herics and Co", domain: null, type: "customer", status: "qualified", owner: null, important: false },
  { name: "Rnr Motorsports Inc", domain: null, type: "customer", status: "contacted", owner: null, important: false },
  { name: "Hiks Solutions", domain: null, type: "investor", status: "proposal", owner: "Lan Pham", important: true },
  { name: "Northwind Labs", domain: "northwind.io", type: "investor", status: "proposal", owner: CRM_USER, important: false },
  { name: "Brightline Studio", domain: null, type: "lead", status: "lead", owner: null, important: false },
  { name: "Capitol Financial Services", domain: null, type: "investor", status: "proposal", owner: null, important: false },
  { name: "Sigma Digital", domain: null, type: "customer", status: "demo", owner: "Sam Rivera", important: false },
  { name: "Postweb Digital", domain: null, type: "analyst", status: "contacted", owner: null, important: false },
  { name: "Wytech Ltd", domain: null, type: "analyst", status: "contacted", owner: null, important: false },
]

export type FollowUpKind = "quote" | "demo" | "proposal" | "checkin"
export type FollowUpDue = "today" | "tomorrow" | "friday" | "monday"

/** The "Stay in touch" list: who to get back to, soonest first. */
export const CRM_FOLLOWUPS: { contact: string; kind: FollowUpKind; due: FollowUpDue }[] = [
  { contact: "Kestrel", kind: "quote", due: "today" },
  { contact: "Northwind Labs", kind: "demo", due: "tomorrow" },
  { contact: "Hiks Solutions", kind: "proposal", due: "friday" },
  { contact: "Sigma Digital", kind: "checkin", due: "monday" },
]

const LOCALES: Record<Lang, string> = { en: "en-US", vi: "vi-VN" }

export function formatNumber(lang: Lang, value: number) {
  return new Intl.NumberFormat(LOCALES[lang]).format(value)
}
