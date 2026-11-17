import type * as React from "react"
import { format, getDictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import type { ComponentSpec, PropSpec } from "@/lib/spec"

export type DocsPlatform = "web" | "ios" | "android"
export type NativePlatform = "ios" | "android"

const DEFERRED_KEYS = new Set(["props", "components", "parts", "keyboard", "effects"])

export function nativePlatforms(spec: ComponentSpec): NativePlatform[] {
  const status = spec.native?.status
  const platforms: NativePlatform[] = []
  if (status?.ios) platforms.push("ios")
  if (status?.android) platforms.push("android")
  return platforms
}

export function hasNative(spec: ComponentSpec): boolean {
  return nativePlatforms(spec).length > 0
}

export function nativeComponentTitles(
  specs: Record<string, ComponentSpec>,
): string {
  return Object.values(specs)
    .filter(hasNative)
    .map((spec) => spec.title)
    .sort((a, b) => a.localeCompare(b, "en"))
    .join(", ")
}

export function nativeStatusText(spec: ComponentSpec, lang: Lang): string {
  const platforms = nativePlatforms(spec)
  if (!platforms.length) return ""
  const t = getDictionary(lang).componentDoc
  const status = platforms
    .map((platform) =>
      format(t.nativeBadge, {
        platform: t.platformName[platform],
        status: t.nativeStatus[spec.native!.status![platform]!],
      }),
    )
    .join(", ")
  return format(t.nativeLine, { status })
}

export function nativeInitCommand(platform: NativePlatform): string {
  return `npx werewolf-ui init --platform ${platform}`
}

export function nativeInstallCommand(
  name: string,
  platform: NativePlatform,
): string {
  return `npx werewolf-ui add ${name} --platform ${platform}`
}

function listedPlatforms(spec: ComponentSpec, lang: Lang): string {
  const names = nativePlatforms(spec).map(
    (platform) => getDictionary(lang).componentDoc.platformName[platform],
  )
  if (names.length < 2) return names[0] ?? ""
  const and = lang === "vi" ? " và " : " and "
  return `${names.slice(0, -1).join(", ")}${and}${names[names.length - 1]}`
}

export function propNotes(
  spec: ComponentSpec,
  name: string,
  prop: PropSpec,
  lang: Lang,
): string[] {
  const t = getDictionary(lang).componentDoc
  const notes: string[] = []
  if (prop.platforms?.length) {
    notes.push(
      format(t.onlyOn, {
        platforms: prop.platforms
          .map((platform) => t.platformProse[platform])
          .join(", "),
      }),
    )
  }
  const listed = listedPlatforms(spec, lang)
  if (!listed) return notes
  if (spec.native?.deferred?.props?.includes(name))
    notes.push(format(t.deferredProp, { platforms: listed }))
  const values = spec.native?.deferred?.[name]
  if (values?.length && !DEFERRED_KEYS.has(name)) {
    notes.push(
      format(t.deferredValues, {
        platforms: listed,
        values: values.join(", "),
      }),
    )
  }
  return notes
}

export function deferredComponentNote(spec: ComponentSpec, lang: Lang): string {
  const names = spec.native?.deferred?.components
  if (!names?.length) return ""
  return format(getDictionary(lang).componentDoc.deferredComponents, {
    components: names.join(", "),
  })
}

export function exampleCode(
  example: { swift?: string; kotlin?: string },
  platform: NativePlatform,
): string | undefined {
  const code = platform === "ios" ? example.swift : example.kotlin
  return code || undefined
}

/** Touch sizes (pt on iOS, dp on Android), as the token build emits them under `pointer: coarse`. */
export const TOUCH_SIZES: Record<string, number> = { sm: 28, md: 36, lg: 44, xl: 48 }
export const TOUCH_TARGET = 44

/** Inline overrides that give a web render the native sizes inside a device frame. */
export const touchFrameStyle = {
  "--size-element-md": `${TOUCH_SIZES.md}px`,
  "--size-element-lg": `${TOUCH_SIZES.lg}px`,
  "--size-element-xl": `${TOUCH_SIZES.xl}px`,
  "--size-target-min": `${TOUCH_TARGET}px`,
  "--font-size-input": "16px",
} as React.CSSProperties

/** Product names, the same in every language. */
export const FRAMEWORK: Record<DocsPlatform, string> = { web: "React", ios: "SwiftUI", android: "Jetpack Compose" }
export const CODE_LANGUAGE: Record<NativePlatform, string> = { ios: "Swift", android: "Kotlin" }

export const unitFor = (platform: NativePlatform) => (platform === "ios" ? "pt" : "dp")

/** The real size of the previewed control: the size step, its height and the hit area, or null without a size step. */
export function sizeCaption(
  spec: ComponentSpec,
  platform: NativePlatform,
  size: unknown,
): { size: string; height: number; target: number; unit: string } | null {
  const step = typeof size === "string" ? size : String(spec.props.size?.default ?? "")
  const height = TOUCH_SIZES[step]
  if (!spec.props.size || height === undefined) return null
  return { size: step, height, target: Math.max(TOUCH_TARGET, height), unit: unitFor(platform) }
}

/** Does this prop exist on the platform? Props with no `platforms` list exist everywhere. */
const onPlatform = (prop: PropSpec, platform: DocsPlatform) => !prop.platforms || prop.platforms.includes(platform)

export type SupportCell = "yes" | "deferred" | "no"
export type SupportRow = {
  name: string
  /** A deferred enum value of `name` shows indented under its prop. */
  value?: string
  web: SupportCell
  ios: SupportCell
  android: SupportCell
  notes: string[]
}

/** One row per prop, then one indented row per deferred enum value under its prop. */
export function supportRows(spec: ComponentSpec, lang: Lang): SupportRow[] {
  const deferredProps = new Set(spec.native?.deferred?.props ?? [])
  const cell = (name: string, prop: PropSpec, platform: DocsPlatform): SupportCell => {
    if (!onPlatform(prop, platform)) return "no"
    return platform !== "web" && deferredProps.has(name) ? "deferred" : "yes"
  }
  const rows: SupportRow[] = []
  for (const [name, prop] of Object.entries(spec.props)) {
    rows.push({
      name,
      web: cell(name, prop, "web"),
      ios: cell(name, prop, "ios"),
      android: cell(name, prop, "android"),
      notes: propNotes(spec, name, prop, lang),
    })
    for (const value of spec.native?.deferred?.[name] ?? []) {
      if (DEFERRED_KEYS.has(name)) continue
      rows.push({ name, value, web: "yes", ios: "deferred", android: "deferred", notes: [] })
    }
  }
  for (const keys of spec.native?.deferred?.keyboard ?? []) {
    rows.push({ name: "keyboard", value: keys, web: "yes", ios: "deferred", android: "deferred", notes: [] })
  }
  return rows
}

/** "9 of 11 web props, 7 of 9 variants." numbers: the web props, how many a native platform has, and the variant enum. */
export function nativeCoverage(spec: ComponentSpec): { props: number; webProps: number; variants?: number; allVariants?: number } {
  const platforms = nativePlatforms(spec)
  const webProps = Object.entries(spec.props).filter(([, prop]) => onPlatform(prop, "web"))
  const deferredProps = new Set(spec.native?.deferred?.props ?? [])
  const native = webProps.filter(([name, prop]) => !deferredProps.has(name) && platforms.some((p) => onPlatform(prop, p)))
  const all = spec.props.variant?.values
  const deferredVariants = spec.native?.deferred?.variant ?? []
  return {
    props: native.length,
    webProps: webProps.length,
    ...(all?.length ? { variants: all.length - deferredVariants.filter((v) => all.includes(v)).length, allVariants: all.length } : {}),
  }
}

export type PlatformDifferences = {
  nativeOnly: string[]
  webOnly: string[]
  /** Deferred props, and `prop: value` for deferred enum values. */
  deferred: string[]
}

export function platformDifferences(spec: ComponentSpec, platform: NativePlatform): PlatformDifferences {
  const entries = Object.entries(spec.props)
  const nativeOnly = entries.filter(([, p]) => p.platforms && p.platforms.includes(platform) && !p.platforms.includes("web")).map(([n]) => n)
  const deferredProps = spec.native?.deferred?.props ?? []
  const webOnly = entries.filter(([, p]) => p.platforms && p.platforms.includes("web") && !p.platforms.includes(platform)).map(([n]) => n)
  const deferred = [
    ...deferredProps.filter((n) => !webOnly.includes(n)),
    ...Object.entries(spec.native?.deferred ?? {}).flatMap(([name, values]) => (DEFERRED_KEYS.has(name) ? [] : values.map((v) => `${name}: ${v}`))),
    ...(spec.native?.deferred?.keyboard ?? []).map((keys) => `keyboard: ${keys}`),
    ...(spec.native?.deferred?.components ?? []),
    ...(spec.native?.deferred?.effects ?? []).filter((entry) => entry.startsWith(`${platform}:`)).map((entry) => entry.slice(platform.length + 1)),
  ]
  return { nativeOnly, webOnly, deferred }
}

/** The native example that goes with a web example, matched by title. */
export function nativeExampleFor(spec: ComponentSpec, title: string, platform: NativePlatform): string | undefined {
  const match = spec.native?.examples?.find((example) => example.title === title)
  return match ? exampleCode(match, platform) : undefined
}

/** The code under the stage: the spec's Default example, else the first example with code for the platform. */
export function defaultNativeCode(spec: ComponentSpec, platform: NativePlatform): string | undefined {
  const examples = spec.native?.examples ?? []
  const preferred = examples.find((e) => e.title === "Default") ?? examples[0]
  return (preferred && exampleCode(preferred, platform)) || examples.map((e) => exampleCode(e, platform)).find(Boolean)
}
