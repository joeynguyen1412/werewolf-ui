import fs from "node:fs"
import path from "node:path"

export type NativeShot = {
  platform: "ios" | "android"
  theme: "dark" | "light"
  src: string
}

const FILE = /^([a-z0-9-]+)-(ios|android)-(dark|light)\.(png|webp)$/
const PLATFORM_ORDER = { ios: 0, android: 1 }
const THEME_ORDER = { dark: 0, light: 1 }

export function nativeShotsFromNames(
  name: string,
  names: string[],
): NativeShot[] {
  return names
    .flatMap((file) => {
      const match = FILE.exec(file)
      if (!match || match[1] !== name) return []
      const platform = match[2] as NativeShot["platform"]
      const theme = match[3] as NativeShot["theme"]
      return [{ platform, theme, src: `/native/${file}` }]
    })
    .sort(
      (a, b) =>
        PLATFORM_ORDER[a.platform] - PLATFORM_ORDER[b.platform] ||
        THEME_ORDER[a.theme] - THEME_ORDER[b.theme],
    )
}

export function nativeShotsFor(name: string): NativeShot[] {
  const here = import.meta.dirname
  const candidates = [
    here ? path.join(here, "../public/native") : "",
    path.join(process.cwd(), "public/native"),
    path.join(process.cwd(), "apps/docs/public/native"),
  ].filter(Boolean)
  const dir = candidates.find((candidate) => fs.existsSync(candidate))
  if (!dir) return []
  return nativeShotsFromNames(name, fs.readdirSync(dir))
}
