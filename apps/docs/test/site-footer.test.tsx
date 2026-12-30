import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test, vi } from "vitest"

import { SiteFooter } from "@/components/site-footer"

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push() {} }) }))

describe("site footer", () => {
  test("three link columns, the language switch, and no preferences row (mode and theme stay in the library and the docs sidebar)", () => {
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
      "/docs/references",
      "/llms.txt",
      "https://www.npmjs.com/package/werewolf-ui",
      "/terms#section-2",
      "/pro/pricing",
    ])
      expect(out, href).toContain(`href="${href}"`)
    expect(out).not.toContain('href="/features"')
    expect(out).toContain('aria-label="Language"')
    // A GitHub button beside the language switch (Joey, 2026-12-30). The MIT license link stays on this site.
    expect(out.match(/<a[^>]*aria-label="GitHub"[^>]*>/g)).toHaveLength(1)
    expect(out).toMatch(/<a[^>]*href="https:\/\/github\.com\/joeynguyen1412\/werewolf-ui"[^>]*aria-label="GitHub"|<a[^>]*aria-label="GitHub"[^>]*href="https:\/\/github\.com\/joeynguyen1412\/werewolf-ui"/)
    const mark = out.match(/<svg[^>]*data-slot="logo-mark"[^>]*>/)?.[0] ?? ""
    expect(mark).not.toContain("rounded-element")
    expect(out).toContain('rx="22"')
    expect(out).not.toContain('data-slot="prefs-row"')
    expect(out).not.toContain('aria-label="Mode"')
    expect(out).not.toContain('aria-label="Theme"')
  })

  test("a solid card with the tagline and the home link", () => {
    const out = renderToStaticMarkup(<SiteFooter lang="en" />)
    const card = out.match(/<div data-slot="site-footer-card" class="([^"]*)"/)?.[1] ?? ""
    for (const name of ["rounded-page", "bg-background-surface", "border-border", "overflow-hidden", "@container"]) expect(card, name).toContain(name)
    expect(out).toContain("The agent-ready design system built for Agent Experience.")
    expect(out).toContain("text-balance")
    expect(out).not.toContain("text-heading-2")
    expect(out).toContain("© 2026 werewolf-ui")
    expect(out).toContain('href="/terms"')
    expect(out).toContain('href="/privacy"')
    expect(out).toMatch(/>\s*Terms\s*</)
    expect(out).toMatch(/>\s*Privacy\s*</)
    // The footer link reopens the cookie settings; it is a button because it opens a dialog.
    expect(out).toMatch(/<button[^>]*type="button"[^>]*>Cookie settings<\/button>/)
    const cardAt = out.indexOf('data-slot="site-footer-card"')
    const mark = out.indexOf('data-slot="site-footer-mark"')
    expect(mark).toBeGreaterThan(cardAt)
    expect(out).toContain('aria-hidden="true"')
    expect(out).toMatch(/data-slot="site-footer-mark"[^>]*class="[^"]*text-footer-mark/)
    expect(out).toMatch(/<a[^>]*href="\/"[^>]*>.*werewolf-ui<\/a>/s)
    // The logo sits above the tagline.
    expect(out.indexOf('href="/"')).toBeLessThan(out.indexOf("The agent-ready design system built for Agent Experience."))
  })

  test("the aurora floor only with the Pro zone, and no text on it", () => {
    const off = renderToStaticMarkup(<SiteFooter lang="en" />)
    expect(off).not.toContain("data-mesh")
    expect(off).not.toContain("data-aurora")
    expect(off).not.toContain("data-effect-palette")
    const on = renderToStaticMarkup(<SiteFooter lang="en" effects />)
    expect(on).toMatch(/<footer[^>]*data-aurora=""[^>]*data-effect-palette="aurora"/)
    expect(on).toContain('data-pause-offscreen=""')
    expect(on).toContain('data-slot="pause-offscreen"')
    expect(on).not.toContain("data-mesh")
    expect(on).not.toContain("data-grain")
    const cardAt = on.indexOf('data-slot="site-footer-card"')
    const afterMark = on.slice(on.lastIndexOf("</p>"))
    expect(cardAt).toBeGreaterThan(-1)
    expect(afterMark).toBe("</p></div></div></footer>")
  })

  test("Vietnamese keeps the prefixes", () => {
    const out = renderToStaticMarkup(<SiteFooter lang="vi" />)
    for (const href of ["/vi/docs/installation", "/vi/components", "/pro/vi", "/pro/vi/pricing", "/vi/terms", "/vi/privacy", "/vi/terms#section-2"])
      expect(out, href).toContain(`href="${href}"`)
    expect(out).not.toContain('href="/vi/features"')
    expect(out).toContain("Điều khoản")
    expect(out).toContain("Quyền riêng tư")
    expect(out).toContain('aria-label="Ngôn ngữ"')
  })
})
