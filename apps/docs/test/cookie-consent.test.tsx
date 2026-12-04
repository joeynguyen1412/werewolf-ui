// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { CookieConsent } from "@/components/cookie-consent"
import { CONSENT_COOKIE, openConsentSettings } from "@/lib/consent"
import { getDictionary } from "@/lib/dictionaries"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

vi.mock("next/navigation", () => ({ usePathname: () => "/", useSearchParams: () => new URLSearchParams() }))
// The analytics tools are not under test here; they must only be mounted by DocsAnalytics after consent.
vi.mock("@vercel/analytics/next", () => ({ Analytics: () => null }))
vi.mock("posthog-js", () => ({ default: { init() {}, capture() {}, opt_out_capturing() {}, opt_in_capturing() {}, has_opted_out_capturing: () => false } }))

let root: Root
let host: HTMLDivElement

const clearConsent = () => {
  document.cookie = `${CONSENT_COOKIE}=; path=/; max-age=0`
}
const render = (lang: "en" | "vi" = "en") =>
  act(() => {
    root.render(<CookieConsent lang={lang} dict={getDictionary(lang).cookies} />)
  })
const banner = () => document.querySelector('[data-slot="cookie-banner"]')
const button = (name: string) => [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === name)
const setSignal = (value: string | null) =>
  Object.defineProperty(navigator, "doNotTrack", { value, configurable: true })

beforeEach(() => {
  clearConsent()
  setSignal(null)
  host = document.createElement("div")
  document.body.appendChild(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  clearConsent()
})

describe("cookie banner", () => {
  test("shows until a choice is stored, with Settings, Reject and Accept", async () => {
    await render()
    expect(banner()).not.toBeNull()
    expect(banner()?.getAttribute("aria-label")).toBe("Cookie notice")
    for (const name of ["Settings", "Reject", "Accept"]) expect(button(name), name).toBeDefined()
    expect(banner()?.querySelector("a")?.getAttribute("href")).toBe("/privacy#section-5")
  })

  test("Accept and Reject look the same, so refusing is as easy as agreeing", async () => {
    await render()
    expect(button("Accept")?.className).toBe(button("Reject")?.className)
  })

  test("Reject stores a refusal and hides the banner", async () => {
    await render()
    await act(async () => button("Reject")?.click())
    expect(document.cookie).toContain(`${CONSENT_COOKIE}=v1.essential`)
    expect(banner()).toBeNull()
  })

  test("Accept stores consent and hides the banner", async () => {
    await render()
    await act(async () => button("Accept")?.click())
    expect(document.cookie).toContain(`${CONSENT_COOKIE}=v1.analytics`)
    expect(banner()).toBeNull()
  })

  test("a stored choice keeps the banner away", async () => {
    document.cookie = `${CONSENT_COOKIE}=v1.essential; path=/`
    await render()
    expect(banner()).toBeNull()
  })

  test("Do Not Track counts as a refusal and the banner does not ask", async () => {
    setSignal("1")
    await render()
    expect(banner()).toBeNull()
    expect(document.cookie).not.toContain(CONSENT_COOKIE)
  })

  test("Settings opens a dialog with analytics off, and Save stores the choice", async () => {
    await render()
    await act(async () => button("Settings")?.click())
    expect(banner()).toBeNull()
    const dialog = document.querySelector('[data-slot="dialog-content"]')
    expect(dialog?.textContent).toContain("Cookie settings")
    const switches = [...document.querySelectorAll('[data-slot="switch"]')]
    expect(switches).toHaveLength(2)
    expect(switches[0].getAttribute("aria-checked")).toBe("true")
    expect(switches[0].hasAttribute("disabled")).toBe(true)
    expect(switches[1].getAttribute("aria-checked")).toBe("false")
    await act(async () => (switches[1] as HTMLButtonElement).click())
    await act(async () => button("Save choices")?.click())
    expect(document.cookie).toContain(`${CONSENT_COOKIE}=v1.analytics`)
  })

  test("the footer link reopens the dialog after a choice and shows what is stored", async () => {
    document.cookie = `${CONSENT_COOKIE}=v1.analytics; path=/`
    await render()
    expect(banner()).toBeNull()
    await act(async () => openConsentSettings())
    const analytics = document.querySelectorAll('[data-slot="switch"]')[1]
    expect(analytics.getAttribute("aria-checked")).toBe("true")
    await act(async () => (analytics as HTMLButtonElement).click())
    await act(async () => button("Save choices")?.click())
    expect(document.cookie).toContain(`${CONSENT_COOKIE}=v1.essential`)
  })

  test("speaks Vietnamese on the Vietnamese site", async () => {
    await render("vi")
    for (const name of ["Tùy chỉnh", "Từ chối", "Chấp nhận"]) expect(button(name), name).toBeDefined()
    expect(banner()?.querySelector("a")?.getAttribute("href")).toBe("/vi/privacy#section-5")
  })
})
