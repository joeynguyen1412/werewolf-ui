import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { ComparePair } from "@/components/home/compare-pair"
import { GenericScreen, WerewolfScreen } from "@/components/home/compare-screens"
import { homeCopy } from "@/lib/docs/home"
import { locales } from "@/lib/i18n"

const render = (lang: "en" | "vi") => {
  const c = homeCopy(lang)
  return renderToStaticMarkup(
    <ComparePair
      before={<GenericScreen copy={c.demoUi.card} />}
      after={<WerewolfScreen copy={c.demoUi.card} />}
      labels={c.intro}
    />,
  )
}

describe("compare pair", () => {
  test("both screens are shown whole, decorative, with no slider", () => {
    const html = render("en")
    expect(html).not.toContain('type="range"')
    expect(html.match(/<figure/g)).toHaveLength(2)
    expect(html.match(/aria-hidden="true" inert=""/g)).toHaveLength(2)
    expect(html).toContain("Default AI")
    expect(html).toContain("With Werewolf")
    expect(html).toContain('data-slot="card"')
  })

  test("the notes carry the comparison as text, in both languages", () => {
    for (const lang of locales) {
      const c = homeCopy(lang).intro
      expect(c.beforeNotes.length).toBe(c.afterNotes.length)
      const html = render(lang)
      for (const note of [...c.beforeNotes, ...c.afterNotes]) expect(html, note).toContain(note)
    }
  })

  test("the default screen really has the flaws its notes name: three corner styles, no size scale", () => {
    const html = renderToStaticMarkup(<GenericScreen copy={homeCopy("en").demoUi.card} />)
    for (const radius of ["rounded-container", "rounded-full", "rounded-inner"]) expect(html, radius).toContain(radius)
    expect(html).not.toMatch(/h-element-/)
    expect(html).not.toContain('data-slot="button"')
  })
})
