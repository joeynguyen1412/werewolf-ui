import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test, vi } from "vitest"

import { SiteFooter } from "@/components/site-footer"

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push() {} }) }))

describe("site footer", () => {
  test("three link columns and the preferences row", () => {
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
      "https://github.com/joeynguyen1412/werewolf-ui",
      "https://www.npmjs.com/package/werewolf-ui",
      "https://github.com/joeynguyen1412/werewolf-ui/blob/main/LICENSE",
      "/pro/pricing",
    ])
      expect(out, href).toContain(`href="${href}"`)
    expect(out).toContain('data-slot="prefs-row"')
  })

  test("Vietnamese keeps the prefixes", () => {
    const out = renderToStaticMarkup(<SiteFooter lang="vi" />)
    for (const href of ["/vi/docs/installation", "/vi/components", "/pro/vi", "/vi/features", "/pro/vi/pricing"])
      expect(out, href).toContain(`href="${href}"`)
  })
})
