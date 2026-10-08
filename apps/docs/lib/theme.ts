// The accent picker builds a theme in the browser with the same code the token build runs (resolve.mjs), so the
// site never shows a theme the build would refuse and the exported file is the one the install gives.
import { resolveTheme } from "@werewolf-ui/tokens/resolve"
import alias from "../../../tokens/alias.json"
import { DEFAULT_ACCENT, DEFAULT_DENSITY, DEFAULT_SEED } from "@/lib/theme-defaults"

export { DEFAULT_ACCENT, DEFAULT_DENSITY, DENSITIES, type Density } from "@/lib/theme-defaults"

export type Theme = {
  dark: Record<string, string>
  light: Record<string, string>
  touch: Record<string, string>
  tailwind: string
}

const cache = new Map<string, Theme>()

/** The theme for an accent and a density. Throws when the generator's contrast checks fail for that accent. */
export function themeFor(accent: string, density: string = DEFAULT_DENSITY): Theme {
  const key = `${accent}|${density}`
  let theme = cache.get(key)
  if (!theme) {
    theme = resolveTheme({ ...DEFAULT_SEED, accent, density }, alias) as Theme
    cache.set(key, theme)
    if (cache.size > 20) cache.delete(cache.keys().next().value!)
  }
  return theme
}

/** Contents of werewolf.css for this choice. With the defaults it is byte-identical to /tokens.css. */
export const exportCss = (accent: string, density: string = DEFAULT_DENSITY) => themeFor(accent, density).tailwind

const ROOT = "html:root"
// `html` raises specificity above the base blocks. Theme overrides also match nested [data-theme] elements, so dark
// and light panels inside the page follow the picked accent too.
const SELECTOR = {
  dark: 'html[data-theme="dark"],html [data-theme="dark"]',
  light: 'html[data-theme="light"],html [data-theme="light"]',
}

type Flat = Record<string, string>
const sharedNames = (t: Theme) => Object.keys(t.dark).filter((n) => !n.startsWith("color-") && t.dark[n] === t.light[n])

const decl = (vars: Flat) =>
  Object.entries(vars)
    .map(([n, v]) => `--${n}:${v}`)
    .join(";")
const rule = (selector: string, vars: Flat) => (Object.keys(vars).length ? `${selector}{${decl(vars)}}` : "")
const changed = (next: Flat, base: Flat) => Object.fromEntries(Object.entries(next).filter(([n, v]) => base[n] !== v))

/** Only the custom properties that differ from the default theme, as CSS to append after the base tokens. */
export function overrideCss(next: Theme, base: Theme = themeFor(DEFAULT_ACCENT, DEFAULT_DENSITY)): string {
  const nextShared = new Set(sharedNames(next))
  const pick = (t: Theme, mode: "dark" | "light") =>
    Object.fromEntries(Object.entries(t[mode]).filter(([n]) => !nextShared.has(n)))
  const root = Object.fromEntries([...nextShared].map((n) => [n, next.dark[n]]))
  const baseRoot = Object.fromEntries(sharedNames(base).map((n) => [n, base.dark[n]]))
  const rootChanged = changed(root, baseRoot)
  const basePick = (mode: "dark" | "light") =>
    Object.fromEntries(Object.entries(base[mode]).filter(([n]) => !nextShared.has(n)))
  // The touch block is kept whole when the root block changes: the raised-specificity root override would otherwise
  // beat the base touch sizes.
  const touch = Object.keys(rootChanged).length ? rule(ROOT, next.touch) : ""
  return [
    rule(ROOT, rootChanged),
    rule(SELECTOR.dark, changed(pick(next, "dark"), basePick("dark"))),
    rule(SELECTOR.light, changed(pick(next, "light"), basePick("light"))),
    touch && `@media (pointer: coarse){${touch}}`,
  ]
    .filter(Boolean)
    .join("")
}

/** Why the used accent differs from the picked one, if it does. */
export function accentNotice(picked: string, used: string, mode: "dark" | "light"): "adjusted" | "flipped" | null {
  if (picked.toLowerCase() === used.toLowerCase()) return null
  const gray = (hex: string) => {
    const n = parseInt(hex.slice(1), 16)
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    return Math.max(r, g, b) - Math.min(r, g, b) < 12
  }
  return mode === "dark" && gray(picked) ? "flipped" : "adjusted"
}

export const usedAccent = (theme: Theme, mode: "dark" | "light") => theme[mode]["color-accent"]
