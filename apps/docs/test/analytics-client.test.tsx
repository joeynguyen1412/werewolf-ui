// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { CONSENT_COOKIE, writeConsent } from "@/lib/consent"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const posthog = vi.hoisted(() => ({
  loaded: 0,
  optedOut: false,
  init: vi.fn(),
  capture: vi.fn(),
  opt_out_capturing: vi.fn(),
  opt_in_capturing: vi.fn(),
}))

let root: Root
let host: HTMLDivElement
let hold: Promise<void> | null = null

const settle = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 20))))

async function mount() {
  const { DocsAnalytics } = await import("@/lib/analytics-client")
  await act(async () => root.render(<DocsAnalytics />))
  await settle()
}

beforeEach(() => {
  vi.resetModules()
  vi.doMock("next/navigation", () => ({ usePathname: () => "/docs/installation", useSearchParams: () => new URLSearchParams() }))
  vi.doMock("posthog-js", async () => {
    posthog.loaded += 1
    await hold
    return { default: { ...posthog, has_opted_out_capturing: () => posthog.optedOut } }
  })
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test")
  Object.assign(posthog, { loaded: 0, optedOut: false })
  hold = null
  vi.clearAllMocks()
  Object.defineProperty(navigator, "doNotTrack", { value: null, configurable: true })
  document.cookie = `${CONSENT_COOKIE}=; path=/; max-age=0`
  host = document.body.appendChild(document.createElement("div"))
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.unstubAllEnvs()
})

test("the analytics script is not fetched before the visitor opts in, nor after a refusal", async () => {
  await mount()
  expect(posthog.loaded).toBe(0)
  await act(async () => writeConsent(false))
  await settle()
  expect(posthog.loaded).toBe(0)
})

test("opting in fetches it once and records the page the visitor is on", async () => {
  await mount()
  await act(async () => writeConsent(true))
  await settle()
  expect(posthog.loaded).toBe(1)
  expect(posthog.init).toHaveBeenCalledTimes(1)
  expect(posthog.capture).toHaveBeenCalledExactlyOnceWith("$pageview", { $current_url: window.location.href })
})

test("withdrawing consent stops it, and opting in again resumes without a second start", async () => {
  await mount()
  await act(async () => writeConsent(true))
  await settle()
  await act(async () => writeConsent(false))
  await settle()
  expect(posthog.opt_out_capturing).toHaveBeenCalled()
  posthog.optedOut = true
  await act(async () => writeConsent(true))
  await settle()
  expect(posthog.opt_in_capturing).toHaveBeenCalledTimes(1)
  expect(posthog.init).toHaveBeenCalledTimes(1)
})

test("consent withdrawn while the script is on its way starts nothing", async () => {
  let release = () => {}
  hold = new Promise((resolve) => (release = resolve))
  await mount()
  await act(async () => writeConsent(true))
  await act(async () => writeConsent(false))
  release()
  await settle()
  expect(posthog.init).not.toHaveBeenCalled()
  expect(posthog.capture).not.toHaveBeenCalled()
})

test("copying the setup prompt is recorded with the agent, only for a visitor who opted in", async () => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText: vi.fn().mockResolvedValue(undefined) }, configurable: true })
  const { CopyPrompt } = await import("@/components/home/copy-prompt")
  const { homeCopy } = await import("@/lib/docs/home")
  const copy = homeCopy("en").prompt
  await act(async () => root.render(<CopyPrompt copy={copy} />))
  const press = async () => {
    await act(async () => [...host.querySelectorAll("button")].at(-1)!.click())
    await settle()
  }
  await press()
  await act(async () => writeConsent(false))
  await press()
  expect(navigator.clipboard.writeText).toHaveBeenCalledTimes(2)
  expect(posthog.loaded).toBe(0)
  await act(async () => writeConsent(true))
  await press()
  expect(posthog.capture).toHaveBeenCalledExactlyOnceWith("prompt_copied", { agent: "claude" })
})
