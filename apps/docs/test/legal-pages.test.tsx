import fs from "node:fs"
import path from "node:path"

import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { PRO_LICENSE_MARKER, PRO_NAMESPACE } from "../../../packages/cli/scripts/pro-guard.mjs"
import { LegalPage } from "@/components/legal-page"
import { docFor } from "@/lib/docs/all"
import { docToMarkdown } from "@/lib/docs/markdown"
import type { Block } from "@/lib/docs/types"
import { locales } from "@/lib/i18n"
import { LEGAL_PATHS, legalContent, parseLegal, type LegalPageId } from "@/lib/legal"

const ids = (sections: readonly { id: string }[]) => sections.map((section) => section.id)

const textOf = (blocks: readonly Block[]): string[] =>
  blocks.flatMap((block) => {
    if (block.type === "p") return [block.text]
    if (block.type === "list") return block.items
    return []
  })

const allText = (page: LegalPageId, lang: "en" | "vi") => {
  const content = legalContent(page, lang)
  return [content.title, content.updated, ...textOf(content.lead), ...content.sections.flatMap((s) => [s.title, ...textOf(s.blocks)])].join("\n")
}

const legalFiles = fs.readdirSync(path.join(__dirname, "../lib/legal"))

describe("legal pages", () => {
  test("English and Vietnamese list the same sections, numbered from 1", () => {
    for (const page of ["terms", "privacy"] as const) {
      const en = legalContent(page, "en").sections
      const vi = legalContent(page, "vi").sections
      expect(ids(vi)).toEqual(ids(en))
      expect(ids(en)).toEqual(en.map((_, i) => `section-${i + 1}`))
      for (const section of [...en, ...vi]) {
        expect(section.title.trim().length).toBeGreaterThan(0)
        expect(section.blocks.length).toBeGreaterThan(0)
      }
    }
    expect(legalContent("terms", "en").sections).toHaveLength(17)
    expect(legalContent("privacy", "en").sections).toHaveLength(16)
    expect(legalContent("license", "en").sections).toHaveLength(15)
  })

  test("each page carries Legal's date", () => {
    expect(legalContent("terms", "en").updated).toBe("Updated December 3, 2026")
    expect(legalContent("privacy", "en").updated).toBe("Updated December 4, 2026")
    expect(legalContent("terms", "vi").updated).toBe("Cập nhật 03/12/2026")
    expect(legalContent("privacy", "vi").updated).toBe("Cập nhật 04/12/2026")
    expect(legalContent("license", "en").updated).toBe("Version: 1.0")
    expect(textOf(legalContent("license", "en").lead)).toContain("Effective date: December 3, 2026")
  })

  test("terms state the decided commercial cases", () => {
    for (const lang of locales) {
      const text = allText("terms", lang)
      for (const fact of [
        "MIT",
        "Polar",
        "https://polar.sh/legal/checkout-buyer-terms",
        "https://www.werewolf-ui.dev/pro/license",
        "support@werewolf-ui.dev",
      ])
        expect(text, `${lang}: ${fact}`).toContain(fact)
    }
    expect(allText("terms", "en")).toContain("within 14 days")
    expect(allText("terms", "vi")).toContain("14 ngày")
  })

  test("privacy names each provider, the retention and the 30-day deletion", () => {
    for (const lang of locales) {
      const text = allText("privacy", lang)
      for (const fact of ["Cloudflare", "PostHog", "Neon", "Singapore", "Polar", "Resend", "werewolf-lang", "werewolf-consent", "werewolf-docs-prefs", "HMAC-SHA256", "Do Not Track", "Global Privacy Control"])
        expect(text, `${lang}: ${fact}`).toContain(fact)
    }
    expect(allText("privacy", "en")).toContain("12 months")
    expect(allText("privacy", "en")).toContain("within 30 days")
    expect(allText("privacy", "vi")).toContain("12 tháng")
    expect(allText("privacy", "vi")).toContain("30 ngày")
  })

  test("analytics runs only after consent, and the policy says so in both languages", () => {
    for (const lang of locales) {
      const text = allText("privacy", lang)
      expect(text, lang).toContain("Vercel Web Analytics")
    }
    expect(allText("privacy", "en")).toContain("Legal basis: your consent")
    expect(allText("privacy", "en")).toContain("Cookie settings")
    expect(allText("privacy", "vi")).toContain("Cơ sở pháp lý: sự đồng ý của bạn")
    expect(allText("privacy", "vi")).toContain("Cài đặt cookie")
  })

  test("no hosting provider other than Cloudflare, no placeholder, no em dash, no Pro license identifier", () => {
    const pages: [LegalPageId, "en" | "vi"][] = [["terms", "en"], ["terms", "vi"], ["privacy", "en"], ["privacy", "vi"], ["license", "en"], ["license", "vi"]]
    for (const [page, lang] of pages) {
      const text = allText(page, lang)
      // Vercel appears only as the page-view analytics tool (section 6 and 7), never as a host.
      for (const line of text.split("\n").filter((l) => /vercel/i.test(l))) expect(line, `${page} ${lang}`).toMatch(/Web Analytics/)
      expect(text, `${page} ${lang}`).not.toContain("[...]")
      expect(text, `${page} ${lang}`).not.toContain("\u2014")
      expect(text, `${page} ${lang}`).not.toContain(PRO_LICENSE_MARKER)
      expect(text, `${page} ${lang}`).not.toContain(PRO_NAMESPACE)
    }
    for (const file of legalFiles) {
      const source = fs.readFileSync(path.join(__dirname, "../lib/legal", file), "utf8")
      expect(source, file).not.toContain(PRO_LICENSE_MARKER)
      expect(source, file).not.toContain("\u2014")
    }
  })

  test("the Pro License Agreement is English, and the Vietnamese page says so", () => {
    const en = legalContent("license", "en")
    const vi = legalContent("license", "vi")
    expect(en.title).toBe("Werewolf UI Pro License Agreement")
    expect(vi.title).toBe(en.title)
    expect(ids(vi.sections)).toEqual(ids(en.sections))
    expect(textOf(en.lead)).toHaveLength(textOf(vi.lead).length - 1)
    expect(textOf(vi.lead)[0]).toContain("chỉ có bản tiếng Anh")
  })

  test("each section is a heading with lists, and written URLs become links", () => {
    const terms = legalContent("terms", "en")
    const out = renderToStaticMarkup(<LegalPage {...terms} lang="en" />)
    expect(out).toContain("Updated December 3, 2026")
    expect(out.match(/<h2 /g)).toHaveLength(terms.sections.length)
    expect(out).toContain('id="section-2"')
    expect(out).toContain("<ol ")
    expect(out).toContain("<ul ")
    expect(out).toContain('href="https://polar.sh/legal/checkout-buyer-terms"')
    expect(out).toContain('href="https://www.werewolf-ui.dev/pro/license"')
    expect(out).not.toMatch(/href="[^"]*[.,]"/)
    const privacy = renderToStaticMarkup(<LegalPage {...legalContent("privacy", "vi")} lang="vi" />)
    expect(privacy.match(/<h2 /g)).toHaveLength(legalContent("privacy", "vi").sections.length)
    expect(privacy).toContain('<code class="code-inline">werewolf-lang</code>')
  })

  test("the Markdown pages keep one heading per section and the page's own path", () => {
    const terms = docFor("/terms", "en")
    const privacy = docFor("/privacy", "vi")
    const license = docFor("/pro/license", "en")
    expect(terms?.sections.map((section) => section.id)).toEqual(ids(legalContent("terms", "en").sections))
    expect(privacy?.sections.map((section) => section.id)).toEqual(ids(legalContent("privacy", "vi").sections))
    expect(license?.path).toBe(LEGAL_PATHS.license)
    const markdown = docToMarkdown(terms!)
    expect(markdown).toContain("## 2. The free core is MIT")
    expect(markdown).toContain("https://www.werewolf-ui.dev/pro/license")
    expect(markdown).toContain("1. Email support@werewolf-ui.dev")
    expect(docToMarkdown(license!)).toContain("## 3. Grant of license")
  })

  test("parseLegal rejects a file without a date line", () => {
    expect(() => parseLegal("# Title\n\n## 1. First\n\nText.\n")).toThrow()
  })
})
