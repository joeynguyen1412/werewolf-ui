import type { Lang } from "@/lib/i18n"

// The menu of the connected Pro zone: titles and links only, read from the zone's public menu.json. This repository
// holds no Pro list of its own. Without the zone (WEREWOLF_PRO_ORIGIN) or when the file cannot be read, the header
// keeps "Templates" as a plain link.

/** `keywords` are other names a search finds the link by, such as the screens of an app. */
export type ZoneLink = { title: string; href: string; keywords?: string[] }
export type ZoneGroup = { label: string; items: ZoneLink[] }
export type ZoneKind = { id: string; label: string; all: ZoneLink; groups: ZoneGroup[] }
export type ZoneMenu = { all: ZoneLink; kinds: ZoneKind[] }

const MAX_KINDS = 6
const MAX_GROUPS = 24
const MAX_ITEMS = 60
const MAX_TEXT = 120
const MAX_KEYWORDS = 40

const text = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= MAX_TEXT
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value)

/** A path on this site, inside the zone: /pro or /pro/..., never another origin and never a backslash trick. */
const zonePath = (value: unknown): value is string =>
  typeof value === "string" && /^\/pro(\/[A-Za-z0-9._~-]+)*$/.test(value) && !value.split("/").some((part) => /^\.+$/.test(part))

function link(value: unknown): ZoneLink | null {
  if (!isRecord(value) || !text(value.title) || !zonePath(value.href)) return null
  if (value.keywords === undefined) return { title: value.title, href: value.href }
  if (!Array.isArray(value.keywords) || value.keywords.length > MAX_KEYWORDS || !value.keywords.every(text)) return null
  return { title: value.title, href: value.href, keywords: value.keywords }
}

/** The menu of one language from the file's JSON, or null when anything in it is off (the header then falls back). */
export function parseZoneMenu(json: unknown, lang: Lang): ZoneMenu | null {
  if (!isRecord(json) || json.schemaVersion !== 1 || !isRecord(json.langs)) return null
  const menu = json.langs[lang]
  if (!isRecord(menu) || !Array.isArray(menu.kinds) || menu.kinds.length === 0 || menu.kinds.length > MAX_KINDS) return null
  const all = link(menu.all)
  if (!all) return null
  const kinds: ZoneKind[] = []
  for (const raw of menu.kinds) {
    if (!isRecord(raw) || !text(raw.id) || !text(raw.label) || !Array.isArray(raw.groups) || raw.groups.length > MAX_GROUPS) return null
    const kindAll = link(raw.all)
    if (!kindAll) return null
    const groups: ZoneGroup[] = []
    for (const group of raw.groups) {
      if (!isRecord(group) || !text(group.label) || !Array.isArray(group.items) || group.items.length > MAX_ITEMS) return null
      const items = group.items.map(link)
      if (items.some((item) => item === null)) return null
      groups.push({ label: group.label, items: items as ZoneLink[] })
    }
    kinds.push({ id: raw.id, label: raw.label, all: kindAll, groups })
  }
  return { all, kinds }
}

/** The zone's menu for one language, kept for an hour; null without the zone or when it does not answer in time. */
export async function fetchZoneMenu(lang: Lang, env: Record<string, string | undefined> = process.env): Promise<ZoneMenu | null> {
  const origin = env.WEREWOLF_PRO_ORIGIN?.replace(/\/$/, "")
  if (!origin) return null
  try {
    const response = await fetch(`${origin}/pro/menu.json`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(4000) })
    if (!response.ok) return null
    return parseZoneMenu(await response.json(), lang)
  } catch {
    return null
  }
}
