import { format, getDictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import type { ComponentSpec, PropSpec } from "@/lib/spec"

export type DocsPlatform = "web" | "ios" | "android"
export type NativePlatform = "ios" | "android"

const DEFERRED_KEYS = new Set(["props", "components"])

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
