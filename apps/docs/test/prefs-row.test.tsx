import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test, vi } from "vitest"

import { DocsShell } from "@/components/docs-sidebar"
import { PrefsRow } from "@/components/prefs-row"
import { ThemePanel } from "@/components/theme-panel"
import { getDictionary } from "@/lib/dictionaries"
import { navFor } from "@/lib/nav"

vi.mock("next/navigation", () => ({ usePathname: () => "/docs/tokens", useRouter: () => ({ push() {} }) }))

const en = getDictionary("en")

describe("preferences row", () => {
  test("mode, theme panel, then language", () => {
    const out = renderToStaticMarkup(<PrefsRow lang="en" dict={en} />)
    const order = ['aria-label="Mode"', 'aria-label="Theme"', 'aria-label="Language"'].map((s) => out.indexOf(s))
    expect(order.every((i) => i > -1)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
  })

  test("the theme trigger has an icon-only and a text variant", () => {
    const icon = renderToStaticMarkup(<ThemePanel dict={en} trigger="icon" />)
    expect(icon).toContain('aria-label="Theme"')
    expect(icon).not.toContain(">Theme<")
    const text = renderToStaticMarkup(<ThemePanel dict={en} trigger="text" />)
    expect(text).toContain(">Customize<")
    expect(text).not.toContain('aria-label="Theme"')
  })

  test("the docs sidebar shows the row in its footer", () => {
    const out = renderToStaticMarkup(
      <DocsShell
        nav={navFor("en", en)}
        componentNav={navFor("en", en, "components")}
        componentLabel="Components"
        componentMenuLabel="Components menu"
        label="Docs"
        menuLabel="Docs menu"
        copyPage={null}
        footer={<PrefsRow lang="en" dict={en} />}
      >
        <p>Page</p>
      </DocsShell>,
    )
    expect(out).toMatch(/data-slot="sidebar-footer"[\s\S]*data-slot="prefs-row"/)
  })
})
