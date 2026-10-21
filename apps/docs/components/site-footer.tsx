import Link from "next/link"

import { LinkPending } from "@/components/nav-pending"
import { getDictionary } from "@/lib/dictionaries"
import { localePath, proPath, type Lang } from "@/lib/i18n"
import { proHref } from "@/lib/site-zone"
import { GITHUB_URL, LICENSE_URL, NPM_URL } from "@/lib/site-links"
import { LogoMark } from "./logo-mark"
import { PrefsRow } from "./prefs-row"
import { ZoneLink } from "./zone-link"

type FooterLink = {
  label: string
  href: string
  internal?: boolean
  zone?: boolean
}

const linkClassName =
  "inline-flex min-h-(--size-target-min) items-center rounded-inner text-sm text-text-secondary outline-hidden transition-control duration-fast ease-standard hover:text-text-primary focus-visible:focus-ring"

export function SiteFooter({ lang }: { lang: Lang }) {
  const dict = getDictionary(lang)
  const f = dict.footer
  const columns: { id: string; title: string; links: FooterLink[] }[] = [
    {
      id: "footer-product",
      title: f.product,
      links: [
        {
          label: dict.header.docs,
          href: localePath(lang, "/docs/installation"),
          internal: true,
        },
        {
          label: dict.header.components,
          href: localePath(lang, "/components"),
          internal: true,
        },
        { label: dict.header.pro, href: proPath(lang), zone: true },
        {
          label: dict.header.features,
          href: localePath(lang, "/features"),
          internal: true,
        },
      ],
    },
    {
      id: "footer-resources",
      title: f.resources,
      links: [
        {
          label: dict.nav.installation,
          href: localePath(lang, "/docs/installation"),
          internal: true,
        },
        { label: "llms.txt", href: "/llms.txt" },
        { label: dict.header.github, href: GITHUB_URL },
        { label: "npm", href: NPM_URL },
      ],
    },
    {
      id: "footer-legal",
      title: f.legal,
      links: [
        { label: f.license, href: LICENSE_URL },
        { label: f.proTerms, href: proHref(lang, "/pricing"), zone: true },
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
          <nav key={column.id} aria-labelledby={column.id} className="flex flex-col gap-sm">
            <h2 id={column.id} className="text-sm font-medium text-text-primary">
              {column.title}
            </h2>
            <ul className="flex flex-col gap-xs">
              {column.links.map((link) => (
                <li key={link.href + link.label}>
                  {link.internal ? (
                    <Link href={link.href} className={linkClassName}>
                      {link.label}
                      <LinkPending href={link.href} />
                    </Link>
                  ) : link.zone ? (
                    <ZoneLink lang={lang} href={link.href} className={linkClassName}>
                      {link.label}
                    </ZoneLink>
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
