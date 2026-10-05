// Site-wide docs preferences: light/dark, accent and density. Stored in localStorage and applied by
// an inline script in <head> before first paint, so the page never flashes the wrong theme.

export type ThemePref = "system" | "light" | "dark"
export type SitePrefs = { theme: ThemePref; accent: string; density: string; css: string }

export const PREFS_KEY = "werewolf-docs-prefs"
export const PREFS_STYLE_ID = "werewolf-docs-prefs"
export const VARIANTS_URL = "/theme-variants.json"

export type ThemeVariants = {
  defaults: { accent: string; density: string }
  accents: Record<string, { hex: string; css: string }>
  densities: Record<string, { css: string }>
}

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

// Runs before React. Keep it dependency-free and tolerant of bad storage.
export const prefsScript = `(function(){try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(PREFS_KEY)})||"{}")||{};var t=p.theme==="light"||p.theme==="dark"?p.theme:(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");document.documentElement.setAttribute("data-theme",t);if(typeof p.css==="string"&&p.css){var s=document.createElement("style");s.id=${JSON.stringify(PREFS_STYLE_ID)};s.textContent=p.css;document.head.appendChild(s)}}catch(e){document.documentElement.setAttribute("data-theme","dark")}})()`

export function applyPrefs(prefs: SitePrefs, prefersLight: boolean) {
  const root = document.documentElement
  root.setAttribute("data-theme", resolveTheme(prefs.theme, prefersLight))
  let style = document.getElementById(PREFS_STYLE_ID)
  if (!style) {
    style = document.createElement("style")
    style.id = PREFS_STYLE_ID
    document.head.appendChild(style)
  }
  style.textContent = prefs.css
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
}
