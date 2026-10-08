import type { Lang } from "@/lib/i18n"
import { en, type Dictionary } from "./en"
import { vi } from "./vi"

export type { Dictionary }

const dictionaries: Record<Lang, Dictionary> = { en, vi }

export const getDictionary = (lang: Lang): Dictionary => dictionaries[lang]

/** "{count} components" with { count: 37 }. Throws on a placeholder with no value, so none ships as text. */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    if (!(key in values)) throw new Error(`missing value for {${key}} in "${template}"`)
    return String(values[key])
  })
}
