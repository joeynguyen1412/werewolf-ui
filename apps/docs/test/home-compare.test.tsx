import { readFileSync } from "node:fs"
import path from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { COMPARE_PINS, ComparePair, litNotes } from "@/components/home/compare-pair"
import { DashboardBeforeScreen } from "@/components/home/dashboard/before"
import { CRM_CONTACTS, CRM_FOLLOWUPS, CRM_OWNERS, CRM_PIPELINE } from "@/components/home/dashboard/data"
import { DashboardScreen } from "@/components/home/dashboard/screen"
import { homeCopy } from "@/lib/docs/home"
import { locales } from "@/lib/i18n"

const render = (lang: "en" | "vi") => {
  const c = homeCopy(lang)
  return renderToStaticMarkup(
    <ComparePair
      before={<DashboardBeforeScreen title={c.intro.before} />}
      after={<DashboardScreen lang={lang} copy={c.dashboard} />}
      labels={c.intro}
    />,
  )
}

describe("compare pair", () => {
  test("both screens share one decorative frame, cut by one handle", () => {
    const html = render("en")
    expect(html.match(/data-slot="canvas-frame"/g)).toHaveLength(1)
    expect(html.match(/aria-hidden="true" inert=""/g)).toHaveLength(1)
    expect(html).toContain('data-slot="dashboard-before"')
    expect(html).toContain('data-slot="dashboard-shell"')
    expect(html).toContain("clip-path:inset(0 0 0 50%)")
    expect(html.match(/role="slider"/g)).toHaveLength(1)
    expect(html).toContain('aria-label="Compare the two screens"')
    expect(html).toContain('aria-valuenow="50"')
    expect(html).toContain('aria-valuetext="50% default AI"')
  })

  test("the before screen is a static image, never an iframe", () => {
    const html = render("en")
    expect(html).not.toContain("<iframe")
    expect(html).toContain("<img")
  })

  test("the notes carry the comparison as text, in both languages", () => {
    for (const lang of locales) {
      const c = homeCopy(lang).intro
      expect(c.beforeNotes.length).toBe(c.afterNotes.length)
      expect(c.sliderValue).toContain("{n}")
      expect(c.text).not.toMatch(/CRM/)
      const html = render(lang)
      for (const note of [...c.beforeNotes, ...c.afterNotes]) expect(html, note).toContain(note)
    }
  })

  test("the before page shows the same CRM: the same contacts, counts and follow-ups", () => {
    const page = readFileSync(path.resolve(__dirname, "../public/demo/dashboard-before.html"), "utf8")
    for (const contact of CRM_CONTACTS) expect(page, contact.name).toContain(`n:'${contact.name}'`)
    for (const owner of CRM_OWNERS) if (owner.name) expect(page, owner.name).toContain(`n:'${owner.name}',c:${owner.count}`)
    for (const step of CRM_PIPELINE) expect(page, step.status).toMatch(new RegExp(`s:'${step.status}',c:${step.count}`, "i"))
    for (const item of CRM_FOLLOWUPS.slice(0, 3)) expect(page, item.contact).toContain(`n:'${item.contact}'`)
    expect(page).toContain("Total contacts',30")
    expect(page).toContain('<meta name="robots" content="noindex">')
  })
})

describe("compare pins", () => {
  test("six numbered pins sit over the screens, decorative, and the handle's side decides which show", () => {
    const html = render("en")
    expect(html).toContain('data-slot="compare-pins"')
    expect(html.match(/data-pin="(before|after)-\d"/g)).toHaveLength(6)
    expect(COMPARE_PINS.before).toHaveLength(3)
    expect(COMPARE_PINS.after).toHaveLength(3)
  })

  test("a pin shows only while its side is revealed", () => {
    expect(litNotes(100)).toEqual({ before: [true, true, true], after: [false, false, false] })
    expect(litNotes(0)).toEqual({ before: [false, false, false], after: [true, true, true] })
    expect(litNotes(50)).toEqual({ before: [true, true, true], after: [true, true, true] })
  })

  test("a pin appears one by one as the handle passes it, with a margin so it never flickers", () => {
    const [first, second, third] = COMPARE_PINS.before
    expect(litNotes(first.x).before[0]).toBe(false)
    expect(litNotes(first.x + 2).before).toEqual([true, false, false])
    expect(litNotes(third.x + 2).before).toEqual([true, true, true])
    expect(second.x).toBeGreaterThan(first.x)
    const [a, b, c] = COMPARE_PINS.after
    expect(litNotes(c.x).after[2]).toBe(false)
    expect(litNotes(c.x - 2).after).toEqual([false, false, true])
    expect(litNotes(a.x - 2).after).toEqual([true, true, true])
    expect(b.x).toBeGreaterThan(a.x)
  })

  test("every pin sits inside the screen", () => {
    for (const pin of [...COMPARE_PINS.before, ...COMPARE_PINS.after]) {
      expect(pin.x).toBeGreaterThan(0)
      expect(pin.x).toBeLessThan(100)
      expect(pin.y).toBeGreaterThan(0)
      expect(pin.y).toBeLessThan(100)
    }
    expect(Math.max(...COMPARE_PINS.before.map((p) => p.x))).toBeLessThan(Math.min(...COMPARE_PINS.after.map((p) => p.x)))
  })

  test("notes are emphasised by color and weight, never by opacity", () => {
    const html = render("en")
    expect(html).not.toMatch(/data-lit[^>]*opacity-(?!0\b|100\b|pending|disabled|subtle)/)
  })
})
