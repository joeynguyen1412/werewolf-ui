// Cookie consent for the docs site. One optional category (analytics) is off until the visitor opts in. Everything else
// the site stores (language cookie, theme, favorites, this choice) is functional and needs no consent (privacy
// policy, section 5). The choice lives in a first-party cookie on path /, so the Pro zone under /pro reads the same one.

export const CONSENT_COOKIE = "werewolf-consent"
/** Bump when a new optional category appears, so earlier choices are asked again. */
export const CONSENT_VERSION = 1
export const CONSENT_EVENT = "werewolf-consent-change"
export const CONSENT_OPEN_EVENT = "werewolf-consent-open"
// Six months, the longest a refusal is commonly kept before asking again.
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 183

/**
 * pending: nothing chosen yet (the banner shows). granted and denied: the visitor's choice for analytics. signal: the
 * browser sends Do Not Track or Global Privacy Control, which counts as a refusal and is not asked about.
 */
export type ConsentStatus = "pending" | "granted" | "denied" | "signal"

const GRANTED = `v${CONSENT_VERSION}.analytics`
const DENIED = `v${CONSENT_VERSION}.essential`

/** The status a cookie header holds. Anything that is not exactly the current version reads as pending. */
export function parseConsent(cookieHeader: string): Exclude<ConsentStatus, "signal"> {
  for (const part of cookieHeader.split(";")) {
    const [name, ...rest] = part.trim().split("=")
    if (name !== CONSENT_COOKIE) continue
    const value = rest.join("=")
    if (value === GRANTED) return "granted"
    if (value === DENIED) return "denied"
  }
  return "pending"
}

export function consentCookie(granted: boolean, secure: boolean): string {
  return `${CONSENT_COOKIE}=${granted ? GRANTED : DENIED}; path=/; max-age=${CONSENT_MAX_AGE}; samesite=lax${secure ? "; secure" : ""}`
}

/** Do Not Track or Global Privacy Control: a signal the browser sends for the visitor, which wins over the cookie. */
export function privacySignal(): boolean {
  if (typeof navigator === "undefined") return true
  const legacy =
    typeof window === "undefined" ? undefined : (window as Window & { doNotTrack?: string }).doNotTrack
  const dnt = navigator.doNotTrack ?? legacy
  const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl
  return dnt === "1" || dnt === "yes" || gpc === true
}

/** Client only. Stable between calls while nothing changes, so it can be a useSyncExternalStore snapshot. */
export function readConsent(): ConsentStatus {
  if (typeof document === "undefined") return "pending"
  if (privacySignal()) return "signal"
  return parseConsent(document.cookie)
}

export function writeConsent(granted: boolean) {
  document.cookie = consentCookie(granted, window.location.protocol === "https:")
  window.dispatchEvent(new Event(CONSENT_EVENT))
}

export function subscribeConsent(callback: () => void): () => void {
  window.addEventListener(CONSENT_EVENT, callback)
  return () => window.removeEventListener(CONSENT_EVENT, callback)
}

/** Opens the settings dialog, from the footer link. */
export function openConsentSettings() {
  window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))
}
