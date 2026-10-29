// Site-wide docs preferences: light/dark and the theme seed (accent, gray tint, radius). Stored in localStorage and
// applied by an inline script in <head> before first paint, so the page never flashes the wrong theme.

export type ThemePref = "system" | "light" | "dark"
/**
 * accent is a hex string, tint a number 0..1, radius a radius level name; "" or null means the default seed's value.
 * css is the override those choices produce.
 */
export type SitePrefs = {
  theme: ThemePref
  accent: string
  tint: number | null
  radius: string
  css: string
}

export const PREFS_KEY = "werewolf-docs-prefs"
export const PREFS_STYLE_ID = "werewolf-docs-prefs"
export const PREFS_EVENT = "werewolf-prefs-change"
export const PRESALE_KEY = "werewolf-presale-dismissed"
/**
 * The longest override CSS applied from storage. The panel writes about 3 KB at most (every color and radius token
 * changed), so anything longer did not come from the panel and is dropped instead of injected into the page.
 */
export const PREFS_CSS_MAX = 16_384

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

export const prefsScript = `(function(){try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(PREFS_KEY)})||"{}")||{};var t=p.theme==="light"||p.theme==="dark"?p.theme:(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");document.documentElement.setAttribute("data-theme",t);if(typeof p.css==="string"&&p.css&&p.css.length<=${PREFS_CSS_MAX}){var s=document.createElement("style");s.id=${JSON.stringify(PREFS_STYLE_ID)};s.textContent=p.css;document.head.appendChild(s)}}catch(e){document.documentElement.setAttribute("data-theme","dark")};try{var d=localStorage.getItem(${JSON.stringify(PRESALE_KEY)});if(d)document.documentElement.setAttribute("data-presale-dismissed",d)}catch(e){}})()`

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
  styleElement().textContent = css.length <= PREFS_CSS_MAX ? css : ""
}

/** Restores the stored theme onto the document after a navigation replaces <html>. Does not write storage. */
export function applyStoredPrefs() {
  try {
    const stored = readPrefs(localStorage.getItem(PREFS_KEY))
    document.documentElement.setAttribute("data-theme", resolveTheme(stored.theme, prefersLight()))
    if (typeof stored.css === "string") previewCss(stored.css)
    const dismissed = localStorage.getItem(PRESALE_KEY)
    if (dismissed) document.documentElement.setAttribute("data-presale-dismissed", dismissed)
  } catch {
    document.documentElement.setAttribute("data-theme", "dark")
  }
}

export function applyPrefs(prefs: SitePrefs, prefersLight: boolean) {
  document.documentElement.setAttribute("data-theme", resolveTheme(prefs.theme, prefersLight))
  previewCss(prefs.css)
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  window.dispatchEvent(new Event(PREFS_EVENT))
}

export function subscribePrefs(callback: () => void): () => void {
  window.addEventListener(PREFS_EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(PREFS_EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}

export function storedTheme(): ThemePref {
  const theme = readPrefs(localStorage.getItem(PREFS_KEY)).theme
  return theme === "light" || theme === "dark" ? theme : "system"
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
    tint: stored.tint ?? null,
    radius: stored.radius ?? "",
    css: stored.css ?? "",
    ...patch,
  }
  applyPrefs(next, prefersLight())
  return next
}

/**
 * Follows the OS while the stored choice is "system". The panel trigger calls it because the trigger is always
 * mounted; the mode switch unmounts with the closed panel.
 */
export function followSystemTheme(): () => void {
  const mq = window.matchMedia(LIGHT_QUERY)
  const sync = () => {
    const pref = readPrefs(localStorage.getItem(PREFS_KEY)).theme
    if (pref !== "light" && pref !== "dark") document.documentElement.setAttribute("data-theme", resolveTheme("system", mq.matches))
  }
  mq.addEventListener("change", sync)
  return () => mq.removeEventListener("change", sync)
}
