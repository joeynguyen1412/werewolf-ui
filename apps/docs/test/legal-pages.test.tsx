import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { LegalPage } from "@/components/legal-page"
import { en } from "@/lib/dictionaries/en"
import { vi } from "@/lib/dictionaries/vi"
import { docFor } from "@/lib/docs/all"
import { docToMarkdown } from "@/lib/docs/markdown"

const ids = (sections: readonly { id: string }[]) => sections.map((section) => section.id)

describe("legal pages", () => {
  test("English and Vietnamese list the same cases", () => {
    expect(ids(vi.legal.terms)).toEqual(ids(en.legal.terms))
    expect(ids(vi.legal.privacy)).toEqual(ids(en.legal.privacy))
    for (const section of [...en.legal.terms, ...en.legal.privacy, ...vi.legal.terms, ...vi.legal.privacy]) {
      expect(section.title.trim().length).toBeGreaterThan(0)
      expect(section.body.trim().length).toBeGreaterThan(0)
    }
  })

  test("terms state the decided commercial cases", () => {
    const text = en.legal.terms.map((section) => section.body).join("\n")
    for (const fact of ["MIT license", "Polar", "license key is open", "14 days", "5 people", "4 people", "support@werewolf-ui.dev"]) {
      expect(text).toContain(fact)
    }
    const vietnamese = vi.legal.terms.map((section) => section.body).join("\n")
    for (const fact of ["MIT", "Polar", "đã mở", "14 ngày", "5 người", "4 người", "support@werewolf-ui.dev"]) {
      expect(vietnamese).toContain(fact)
    }
  })

  test("privacy names each store", () => {
    const text = en.legal.privacy.map((section) => section.body).join("\n")
    for (const fact of [
      "werewolf-lang",
      "werewolf-docs-prefs",
      "werewolf-presale-dismissed",
      "werewolf-favorites",
      "werewolf-account",
      "werewolf-pro-access",
      "Vercel Web Analytics",
      "PostHog",
      "HMAC-SHA256",
      "Do Not Track",
      "Polar",
      "pro_email",
      "Resend",
      "SHA-256",
      "werewolf-pro",
      "one hour",
    ]) {
      expect(text).toContain(fact)
    }
    const vietnamese = vi.legal.privacy.map((section) => section.body).join("\n")
    for (const fact of ["werewolf-lang", "werewolf-docs-prefs", "werewolf-favorites", "werewolf-account", "Polar", "SHA-256", "pro_email", "PostHog", "Do Not Track"]) {
      expect(vietnamese).toContain(fact)
    }
  })

  test("each case is a heading, with the license and pricing links", () => {
    const out = renderToStaticMarkup(
      <LegalPage
        title={en.legal.termsTitle}
        updated={en.legal.updated}
        sections={en.legal.terms}
        links={{
          mit: { href: "https://example.com/LICENSE", label: en.footer.license },
          price: { href: "/pro/pricing", label: en.legal.pricing },
        }}
      />,
    )
    expect(out).toContain("Updated 16 November 2026")
    expect(out.match(/<h2 /g)).toHaveLength(en.legal.terms.length)
    expect(out).toContain('href="https://example.com/LICENSE"')
    expect(out).toContain('href="/pro/pricing"')
    const privacy = renderToStaticMarkup(
      <LegalPage title={en.legal.privacyTitle} updated={en.legal.updated} sections={en.legal.privacy} />,
    )
    expect(privacy.match(/<h2 /g)).toHaveLength(en.legal.privacy.length)
  })

  test("the markdown page keeps one heading per case", () => {
    const terms = docFor("/terms", "en")
    const privacy = docFor("/privacy", "vi")
    expect(terms?.sections.map((section) => section.id)).toEqual(ids(en.legal.terms))
    expect(privacy?.sections.map((section) => section.id)).toEqual(ids(vi.legal.privacy))
    const markdown = docToMarkdown(terms!)
    expect(markdown).toContain("## Price")
    expect(markdown).toContain("https://www.werewolf-ui.dev/pro/pricing")
    expect(markdown).toContain("https://github.com/joeynguyen1412/werewolf-ui/blob/main/LICENSE")
  })
})
