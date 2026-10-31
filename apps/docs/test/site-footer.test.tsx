import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test, vi } from "vitest"

import { SiteFooter } from "@/components/site-footer"

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push() {} }) }))

describe("site footer", () => {
  test("three link columns, and no preferences row (the library and the docs sidebar have it)", () => {
    const out = renderToStaticMarkup(<SiteFooter lang="en" />)
    expect(out).toContain('data-slot="site-footer"')
    for (const [id, name] of [
      ["footer-product", "Product"],
      ["footer-resources", "Resources"],
      ["footer-legal", "Legal"],
    ]) {
      expect(out).toContain(`<nav aria-labelledby="${id}"`)
      expect(out).toContain(`id="${id}"`)
      expect(out).toMatch(new RegExp(`<h2 id="${id}"[^>]*>${name}</h2>`))
    }
    for (const href of [
      "/docs/installation",
      "/components",
      "/pro",
      "/features",
      "/llms.txt",
      "https://www.npmjs.com/package/werewolf-ui",
      "https://github.com/joeynguyen1412/werewolf-ui/blob/main/LICENSE",
      "/pro/pricing",
    ])
      expect(out, href).toContain(`href="${href}"`)
    expect(out).not.toContain('data-slot="prefs-row"')
  })

  test("a solid card with the tagline and the home link", () => {
    const out = renderToStaticMarkup(<SiteFooter lang="en" />)
    const card = out.match(/<div data-slot="site-footer-card" class="([^"]*)"/)?.[1] ?? ""
    for (const name of ["rounded-page", "bg-background-surface", "border-border"]) expect(card, name).toContain(name)
    expect(out).toContain("Design tokens, components and rules for AI coding agents.")
    expect(out).toMatch(/<a[^>]*href="\/"[^>]*>.*werewolf-ui<\/a>/s)
    // The logo sits above the tagline, and the footer has no GitHub link (Joey, 2026-10-31).
    expect(out.indexOf('href="/"')).toBeLessThan(out.indexOf("Design tokens, components and rules"))
    expect(out).not.toContain('href="https://github.com/joeynguyen1412/werewolf-ui"')
  })

  test("the aurora floor only with the Pro zone, and no text on it", () => {
    const off = renderToStaticMarkup(<SiteFooter lang="en" />)
    expect(off).not.toContain("data-aurora")
    expect(off).not.toContain("data-effect-palette")
    const on = renderToStaticMarkup(<SiteFooter lang="en" effects />)
    expect(on).toMatch(/<footer[^>]*data-aurora=""[^>]*data-effect-palette="aurora"/)
    expect(on).not.toContain("data-grain")
    const card = on.indexOf('data-slot="site-footer-card"')
    const afterCard = on.slice(on.lastIndexOf("</div></div></div>"))
    expect(card).toBeGreaterThan(-1)
    expect(afterCard).toBe("</div></div></div></footer>")
  })

  test("Vietnamese keeps the prefixes", () => {
    const out = renderToStaticMarkup(<SiteFooter lang="vi" />)
    for (const href of ["/vi/docs/installation", "/vi/components", "/pro/vi", "/vi/features", "/pro/vi/pricing"])
      expect(out, href).toContain(`href="${href}"`)
  })
})
