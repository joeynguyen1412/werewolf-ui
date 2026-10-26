import { readFileSync } from "node:fs"
import path from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { ComparePair } from "@/components/home/compare-pair"
import { CrmAfterScreen } from "@/components/home/crm-demo/after"
import { CrmBeforeScreen } from "@/components/home/crm-demo/before"
import { CRM_CONTACTS } from "@/components/home/crm-demo/data"
import { homeCopy } from "@/lib/docs/home"
import { locales } from "@/lib/i18n"

const render = (lang: "en" | "vi") => {
  const c = homeCopy(lang)
  return renderToStaticMarkup(
    <ComparePair before={<CrmBeforeScreen />} after={<CrmAfterScreen lang={lang} />} labels={c.intro} />,
  )
}

describe("compare pair", () => {
  test("both screens share one decorative frame, cut by one handle", () => {
    const html = render("en")
    expect(html.match(/data-slot="crm-frame"/g)).toHaveLength(1)
    expect(html.match(/aria-hidden="true" inert=""/g)).toHaveLength(1)
    expect(html).toContain('data-slot="crm-before"')
    expect(html).toContain('data-slot="crm-after"')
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
      const html = render(lang)
      for (const note of [...c.beforeNotes, ...c.afterNotes]) expect(html, note).toContain(note)
    }
  })

  test("the before page shows the same contacts as the after screen", () => {
    const page = readFileSync(path.resolve(__dirname, "../public/demo/crm-before.html"), "utf8")
    for (const contact of CRM_CONTACTS) expect(page, contact.name).toContain(`n:'${contact.name}'`)
  })
})
