import { readFileSync } from "node:fs"
import path from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { ComparePair } from "@/components/home/compare-pair"
import { DashboardBeforeScreen } from "@/components/home/dashboard/before"
import { DASHBOARD_ACTIVITY, DASHBOARD_ORDERS, DASHBOARD_REVENUE } from "@/components/home/dashboard/data"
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

  test("the before page loads only in the browser, never in the server render", () => {
    expect(render("en")).not.toContain("<iframe")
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

  test("the before page shows the same dashboard: the same people, orders and revenue", () => {
    const page = readFileSync(path.resolve(__dirname, "../public/demo/dashboard-before.html"), "utf8")
    for (const order of DASHBOARD_ORDERS) expect(page, order.name).toContain(`n:'${order.name}'`)
    for (const item of DASHBOARD_ACTIVITY) expect(page, item.name).toContain(item.name.split(" ")[0])
    expect(page).toContain(`var revenue=[${DASHBOARD_REVENUE.join(",")}]`)
    expect(page).toContain("$48,210")
    expect(page).toContain('<meta name="robots" content="noindex">')
  })
})
