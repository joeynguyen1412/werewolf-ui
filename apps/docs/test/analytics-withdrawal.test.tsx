// @vitest-environment jsdom
// The real posthog-js, not a mock: in the site's cookieless mode it ignores its own opt-out, which a mock can't show.
import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, test, vi } from "vitest"

import { CONSENT_COOKIE, writeConsent } from "@/lib/consent"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
vi.mock("next/navigation", () => ({ usePathname: () => "/docs/installation", useSearchParams: () => new URLSearchParams() }))

const settle = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 50))))

test("a visitor who withdraws consent sends nothing more, not even on leaving the page, and can opt in again", async () => {
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test")
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 200 })))
  Object.defineProperty(navigator, "sendBeacon", { value: () => true, configurable: true })
  Object.defineProperty(navigator, "doNotTrack", { value: null, configurable: true })
  document.cookie = `${CONSENT_COOKIE}=; path=/; max-age=0`
  const { DocsAnalytics, recordEvent } = await import("@/lib/analytics-client")
  const { default: posthog } = await import("posthog-js")
  const captured: string[] = []
  posthog.on("eventCaptured", (data: { event: string }) => void captured.push(data.event))
  const leave = () => window.dispatchEvent(new Event("pagehide"))
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  await act(async () => root.render(<DocsAnalytics />))

  await act(async () => writeConsent(true))
  await settle()
  leave()
  expect(captured).toEqual(["$pageview", "$pageleave"])

  captured.length = 0
  await act(async () => writeConsent(false))
  await settle()
  leave()
  recordEvent("prompt_copied", { agent: "claude" })
  posthog.capture("anything")
  await settle()
  expect(captured).toEqual([])

  await act(async () => writeConsent(true))
  await settle()
  leave()
  expect(captured).toEqual(["$pageview", "$pageleave"])
  act(() => root.unmount())
})
