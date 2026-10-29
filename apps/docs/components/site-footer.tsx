import Link from "next/link"

import { cn } from "@/registry/werewolf/lib/utils"
import { LinkPending } from "@/components/nav-pending"
import { getDictionary } from "@/lib/dictionaries"
import { localePath, proPath, type Lang } from "@/lib/i18n"
import { proHref } from "@/lib/site-zone"
import { GITHUB_URL, LICENSE_URL, NPM_URL } from "@/lib/site-links"
import { LogoMark } from "./logo-mark"
import { ZoneLink } from "./zone-link"

type FooterLink = {
  label: string
  href: string
  internal?: boolean
  zone?: boolean
}

const linkClassName =
  "inline-flex min-h-(--size-target-min) items-center rounded-inner text-sm text-text-secondary outline-hidden transition-control duration-fast ease-standard hover:text-text-primary focus-visible:focus-ring"

// With the Pro zone the footer sits on the aurora floor from /pro/effects.css. The card is solid and the floor below
// it carries no text, so nothing is read over color.
export function SiteFooter({ lang, effects = false }: { lang: Lang; effects?: boolean }) {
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
  const aurora = effects ? { "data-aurora": "", "data-effect-palette": "aurora" } : {}
  return (
    <footer
      data-slot="site-footer"
      {...aurora}
      className="relative isolate border-t border-border pl-safe-left pr-safe-right pb-safe-bottom"
    >
      <div
        className={cn(
          "px-md pt-md md:px-xl md:pt-xl",
          effects ? "pb-[calc(var(--spacing-5xl)*2)]" : "pb-md md:pb-xl",
        )}
      >
        <div
          data-slot="site-footer-card"
          className="relative flex flex-col gap-3xl rounded-page border border-border bg-background-surface p-xl shadow-low md:p-2xl"
        >
          <div className="grid gap-2xl lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <p className="max-w-md text-heading-2 text-text-primary">{f.tagline}</p>
            <div className="grid grid-cols-2 gap-xl sm:grid-cols-3">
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
          </div>
          {/* Theme and language live in the header menus, the docs sidebar and the library pages, not here (Joey,
              2026-10-29). */}
          <div className="flex flex-wrap items-center justify-end gap-lg">
            <Link
              href={localePath(lang, "/")}
              className="flex items-center gap-sm rounded-element font-mono text-sm text-text-primary outline-hidden focus-visible:focus-ring"
            >
              <LogoMark className="size-8" />
              {dict.site.name}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
