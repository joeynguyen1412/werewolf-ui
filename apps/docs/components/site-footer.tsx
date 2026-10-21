import Link from "next/link"

import { getDictionary } from "@/lib/dictionaries"
import { localePath, proPath, type Lang } from "@/lib/i18n"
import { proHref } from "@/lib/pro-zone"
import { GITHUB_URL, LICENSE_URL, NPM_URL } from "@/lib/site-links"
import { LogoMark } from "./logo-mark"
import { PrefsRow } from "./prefs-row"

type FooterLink = { label: string; href: string; internal: boolean }

const linkClassName =
  "rounded-inner text-sm text-text-secondary outline-hidden transition-control duration-fast ease-standard hover:text-text-primary focus-visible:focus-ring"

export function SiteFooter({ lang }: { lang: Lang }) {
  const dict = getDictionary(lang)
  const f = dict.footer
  const columns: { title: string; links: FooterLink[] }[] = [
    {
      title: f.product,
      links: [
        { label: dict.header.docs, href: localePath(lang, "/docs/installation"), internal: true },
        { label: dict.header.components, href: localePath(lang, "/components"), internal: true },
        { label: dict.header.pro, href: proPath(lang), internal: false },
        { label: dict.header.features, href: localePath(lang, "/features"), internal: true },
      ],
    },
    {
      title: f.resources,
      links: [
        { label: dict.nav.installation, href: localePath(lang, "/docs/installation"), internal: true },
        { label: "llms.txt", href: "/llms.txt", internal: false },
        { label: dict.header.github, href: GITHUB_URL, internal: false },
        { label: "npm", href: NPM_URL, internal: false },
      ],
    },
    {
      title: f.legal,
      links: [
        { label: f.license, href: LICENSE_URL, internal: false },
        { label: f.proTerms, href: proHref(lang, "/pricing"), internal: false },
      ],
    },
  ]
  return (
    <footer data-slot="site-footer" className="border-t border-border pl-safe-left pr-safe-right pb-safe-bottom">
      <div className="grid gap-xl px-md py-3xl md:grid-cols-4 md:px-xl">
        <div className="flex flex-col gap-md">
          <Link
            href={localePath(lang, "/")}
            className="flex items-center gap-sm self-start rounded-element font-mono text-sm text-text-primary outline-hidden focus-visible:focus-ring"
          >
            <LogoMark />
            {dict.site.name}
          </Link>
          <p className="max-w-xs text-sm text-text-secondary">{f.tagline}</p>
          <PrefsRow lang={lang} dict={dict} />
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title} className="flex flex-col gap-sm">
            <h2 className="text-sm font-medium text-text-primary">{column.title}</h2>
            <ul className="flex flex-col gap-xs">
              {column.links.map((link) => (
                <li key={link.href + link.label}>
                  {link.internal ? (
                    <Link href={link.href} className={linkClassName}>
                      {link.label}
                    </Link>
                  ) : (
                    <a href={link.href} className={linkClassName}>
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  )
}
