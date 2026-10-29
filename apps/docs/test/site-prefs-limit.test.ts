// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test } from "vitest"

import { PREFS_CSS_MAX, PREFS_KEY, PREFS_STYLE_ID, applyStoredPrefs, prefsScript } from "@/lib/site-prefs"

const style = () => document.getElementById(PREFS_STYLE_ID)
const store = (css: string) => localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: "dark", css }))
const runInlineScript = () => new Function(prefsScript)()

beforeAll(() => {
  window.matchMedia = (media: string) => ({ matches: false, media }) as MediaQueryList
})

afterEach(() => {
  localStorage.clear()
  style()?.remove()
})

describe("stored override CSS is capped", () => {
  test("the inline head script applies CSS the panel could have written", () => {
    store("html:root{--radius-base:0}")
    runInlineScript()
    expect(style()?.textContent).toBe("html:root{--radius-base:0}")
  })

  test("the inline head script drops CSS longer than the cap", () => {
    store(`html:root{--x:${"a".repeat(PREFS_CSS_MAX)}}`)
    runInlineScript()
    expect(style()).toBeNull()
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark")
  })

  test("restoring after a navigation drops CSS longer than the cap", () => {
    store(`html:root{--x:${"a".repeat(PREFS_CSS_MAX)}}`)
    applyStoredPrefs()
    expect(style()?.textContent).toBe("")
  })
})
