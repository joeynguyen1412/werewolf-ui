import Link from "next/link"

import { cn } from "@/registry/werewolf/lib/utils"
import { IntentLink } from "@/components/intent-link"
import { LinkPending } from "@/components/nav-pending"
import { BLOG_PATH } from "@/lib/blog-path"
import { getDictionary } from "@/lib/dictionaries"
import { localePath, proPath, type Lang } from "@/lib/i18n"
import { proHref } from "@/lib/site-zone"
import { NPM_URL, mitLicensePath } from "@/lib/site-links"
import { footerFloor } from "@/site-kit/chrome"
import { CookieSettingsButton } from "./cookie-settings-button"
import { GithubButton } from "./github-button"
import { LanguageSwitch } from "./language-switch"
import { LogoMark } from "./logo-mark"
import { PauseOffscreen } from "./home/pause-offscreen"
import { ZoneLink } from "./zone-link"

type FooterLink = {
  label: string
  href: string
  internal?: boolean
  /** Load the page on hover, touch or focus, not when the footer comes into view. */
  heavy?: boolean
  zone?: boolean
}

const linkClassName =
  "inline-flex min-h-(--size-target-min) items-center rounded-inner text-sm text-text-secondary outline-hidden transition-control duration-fast ease-standard hover:text-text-primary focus-visible:focus-ring"

const metaLinkClassName =
  "inline-flex min-h-(--size-target-min) items-center rounded-inner text-sm text-text-tertiary outline-hidden transition-control duration-fast ease-standard hover:text-text-primary focus-visible:focus-ring"

const COPYRIGHT_YEAR = 2026

// With the Pro zone the footer sits on the aurora from /pro/effects.css. The card is solid and the floor below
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
          heavy: true,
        },
        { label: dict.header.pro, href: proPath(lang), zone: true },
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
        {
          label: dict.nav.references,
          href: localePath(lang, "/docs/references"),
          internal: true,
        },
        { label: dict.header.blog, href: localePath(lang, BLOG_PATH), internal: true },
        { label: "llms.txt", href: "/llms.txt" },
        { label: "npm", href: NPM_URL },
      ],
    },
    {
      id: "footer-legal",
      title: f.legal,
      links: [
        { label: f.license, href: mitLicensePath(lang), internal: true },
        { label: f.proTerms, href: proHref(lang, "/pricing"), zone: true },
      ],
    },
  ]
  const floor = effects ? { [`data-${footerFloor}`]: "", "data-effect-palette": "aurora" } : {}
  return (
    <footer
      data-slot="site-footer"
      data-pause-offscreen={effects ? "" : undefined}
      {...floor}
      className="relative isolate border-t border-border pl-safe-left pr-safe-right pb-safe-bottom"
    >
      {effects ? <PauseOffscreen /> : null}
      <div
        className={cn(
          "px-md pt-md md:px-xl md:pt-xl",
          effects ? "pb-[calc(var(--spacing-5xl)*2)]" : "pb-md md:pb-xl",
        )}
      >
        <div
          data-slot="site-footer-card"
          className="@container relative flex flex-col gap-3xl overflow-hidden rounded-page border border-border bg-background-surface p-xl shadow-low md:p-2xl"
        >
          <div className="grid gap-2xl lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            {/* The logo leads, the tagline under it (Joey, 2026-10-31). Mode and theme stay in the docs sidebar and the
                library pages. The language switch is here (Joey, 2026-11-17). */}
            <div className="flex flex-col items-start gap-lg">
              <Link
                href={localePath(lang, "/")}
                // 32px tall: the ::before reaches size-target-min on touch (44px), like Button.
                className="relative flex items-center gap-sm rounded-element font-mono text-sm text-text-primary outline-hidden focus-visible:focus-ring before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2"
              >
                <LogoMark className="size-8" />
                {dict.site.name}
              </Link>
              <p className="max-w-xs text-balance text-sm text-text-secondary">{f.tagline}</p>
              <div className="flex items-center gap-sm">
                <LanguageSwitch lang={lang} dict={dict.header} />
                <GithubButton variant="secondary" />
              </div>
              <p className="flex flex-wrap items-center gap-x-lg text-sm text-text-tertiary">
                <span>
                  © {COPYRIGHT_YEAR} {dict.site.name}
                </span>
                <Link href={localePath(lang, "/terms")} className={metaLinkClassName}>
                  {f.terms}
                  <LinkPending href={localePath(lang, "/terms")} />
                </Link>
                <Link href={localePath(lang, "/privacy")} className={metaLinkClassName}>
                  {f.privacy}
                  <LinkPending href={localePath(lang, "/privacy")} />
                </Link>
                <CookieSettingsButton className={metaLinkClassName}>{f.cookieSettings}</CookieSettingsButton>
              </p>
            </div>
            <div className="grid grid-cols-2 gap-xl sm:grid-cols-3">
              {columns.map((column) => (
                <nav key={column.id} aria-labelledby={column.id} className="flex flex-col gap-sm">
                  <h2 id={column.id} className="text-sm font-medium text-text-primary">
                    {column.title}
                  </h2>
                  <ul className="flex flex-col gap-xs">
                    {column.links.map((link) => (
                      <li key={link.href + link.label}>
                        {link.heavy ? (
                          <IntentLink href={link.href} className={linkClassName}>
                            {link.label}
                            <LinkPending href={link.href} />
                          </IntentLink>
                        ) : link.internal ? (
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
          <p aria-hidden="true" data-slot="site-footer-mark" className="text-footer-mark">
            {dict.site.name}
          </p>
        </div>
      </div>
    </footer>
  )
}
