import { proPath, type Lang } from "@/lib/i18n"

type Env = Record<string, string | undefined>

export const PRO_EFFECTS_CSS = "/pro/effects.css"
export const PRO_EFFECTS_JS = "/pro/effects.js"
// Pro motion for the homepage (Motion bundled in), from the Pro zone. Elements opt in with data-pro-motion.
export const PRO_MOTION_JS = "/pro/motion.js"
export const PRO_SESSION_URL = "/pro/api/auth/get-session"
export const PRO_ACCESS_URL = "/pro/api/access"
export const PRO_SIGN_OUT_URL = "/pro/api/auth/sign-out"

// Docs and Pro share one origin, so one session: when /pro is connected the header shows Sign in or the account.
export const proZoneEnabled = (env: Env = process.env) => Boolean(env.WEREWOLF_PRO_ORIGIN)

export const proHref = (lang: Lang, path: string) => `${proPath(lang)}${path === "/" ? "" : path}`

const unsafeChar = (char: string) => char === "\\" || char <= "\u001f" || char === "\u007f"

export function sameOriginPath(next: string): string {
  if (!next.startsWith("/") || [...next].some(unsafeChar)) return "/"
  const base = "http://localhost"
  try {
    const url = new URL(next, base)
    return url.origin === base ? `${url.pathname}${url.search}${url.hash}` : "/"
  } catch {
    return "/"
  }
}

export function proLoginHref(lang: Lang, next: string) {
  return `${proHref(lang, "/login")}?next=${encodeURIComponent(sameOriginPath(next))}`
}

export const publicPath = (pathname: string) => pathname.replace(/^\/en(?=\/|$)/, "") || "/"
