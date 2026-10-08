// Site-wide docs preferences: light/dark, accent and density. Stored in localStorage and applied by
// an inline script in <head> before first paint, so the page never flashes the wrong theme.

export type ThemePref = "system" | "light" | "dark"
/** accent is a hex string, or "" for the default. css is the override the accent and density produce. */
export type SitePrefs = {
  theme: ThemePref
  accent: string
  density: string
  css: string
}

export const PREFS_KEY = "werewolf-docs-prefs"
export const PREFS_STYLE_ID = "werewolf-docs-prefs"

export function resolveTheme(pref: ThemePref | undefined, prefersLight: boolean): "light" | "dark" {
  if (pref === "light" || pref === "dark") return pref
  return prefersLight ? "light" : "dark"
}

export function readPrefs(raw: string | null): Partial<SitePrefs> {
  try {
    const p = raw ? JSON.parse(raw) : {}
    return p && typeof p === "object" ? p : {}
  } catch {
    return {}
  }
}

export const prefsScript = `(function(){try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(PREFS_KEY)})||"{}")||{};var t=p.theme==="light"||p.theme==="dark"?p.theme:(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");document.documentElement.setAttribute("data-theme",t);if(typeof p.css==="string"&&p.css){var s=document.createElement("style");s.id=${JSON.stringify(PREFS_STYLE_ID)};s.textContent=p.css;document.head.appendChild(s)}}catch(e){document.documentElement.setAttribute("data-theme","dark")}})()`

function styleElement() {
  let style = document.getElementById(PREFS_STYLE_ID)
  if (!style) {
    style = document.createElement("style")
    style.id = PREFS_STYLE_ID
    document.head.appendChild(style)
  }
  return style
}

/** Applies the override CSS without saving: the live preview while the accent is dragged. */
export function previewCss(css: string) {
  styleElement().textContent = css
}

export function applyPrefs(prefs: SitePrefs, prefersLight: boolean) {
  document.documentElement.setAttribute("data-theme", resolveTheme(prefs.theme, prefersLight))
  previewCss(prefs.css)
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
}

/** While true, transitions are off site-wide (see globals.css), so the page doesn't fade behind every frame. */
export const setDragging = (on: boolean) => document.documentElement.toggleAttribute("data-theme-dragging", on)

const LIGHT_QUERY = "(prefers-color-scheme: light)"
export const prefersLight = () => window.matchMedia(LIGHT_QUERY).matches

/** The stored prefs with `patch` on top, applied to the page and saved. Each control calls this, so none holds the others' values. */
export function savePrefs(patch: Partial<SitePrefs>): SitePrefs {
  const stored = readPrefs(localStorage.getItem(PREFS_KEY))
  const next: SitePrefs = {
    theme: stored.theme ?? "system",
    accent: stored.accent ?? "",
    density: stored.density ?? "",
    css: stored.css ?? "",
    ...patch,
  }
  applyPrefs(next, prefersLight())
  return next
}
