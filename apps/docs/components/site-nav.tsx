"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/ui/badge"
import { LinkPending } from "@/components/nav-pending"
import type { Dictionary } from "@/lib/dictionaries"
import { localePath, parsePathname, proPath, writeLangCookie, type Lang } from "@/lib/i18n"

const linkClassName = [
  "inline-flex h-element-md items-center gap-sm rounded-element px-md font-sans text-sm font-medium text-text-secondary",
  "transition-control duration-fast ease-standard",
  "outline-hidden hover:overlay-hover hover:text-text-primary focus-visible:focus-ring",
  "aria-[current=page]:text-text-primary",
].join(" ")

/**
 * The sections of the site, in header order. Features is coming soon and still opens its page.
 * Note: Pro is another app served at /pro (a multi-zone, see next.config.mjs), in English at /pro and Vietnamese at
 * /pro/vi. It gets a plain link because next/link cannot leave this app.
 */
export function siteLinks(lang: Lang, dict: Dictionary["header"]) {
  return [
    {
      path: "/docs/installation",
      match: "/docs",
      label: dict.docs,
      soon: false,
      zone: false,
    },
    {
      path: "/components",
      match: "/components",
      label: dict.components,
      soon: false,
      zone: false,
    },
    { path: "/features", match: "/features", label: dict.features, soon: true, zone: false },
    { path: proPath(lang), match: "/pro", label: dict.pro, soon: false, zone: true },
  ]
}

export function SiteNav({
  lang,
  dict,
  label,
  className,
  onNavigate,
}: {
  lang: Lang
  dict: Dictionary["header"]
  label: string
  className?: string
  onNavigate?: () => void
}) {
  const { path } = parsePathname(usePathname())
  return (
    <nav aria-label={label} className={className}>
      <ul className="flex flex-col gap-xs lg:flex-row lg:items-center">
        {siteLinks(lang, dict).map((link) => {
          const current = path === link.match || path.startsWith(`${link.match}/`)
          return (
            <li key={link.path}>
              {link.zone ? (
                <a
                  href={link.path}
                  className={cn(linkClassName)}
                  onClick={() => {
                    writeLangCookie(lang)
                    onNavigate?.()
                  }}
                >
                  {link.label}
                </a>
              ) : (
                <Link
                  href={localePath(lang, link.path)}
                  aria-current={current ? "page" : undefined}
                  className={cn(linkClassName)}
                  onClick={onNavigate}
                >
                  {link.label}
                  {link.soon && <Badge>{dict.soon}</Badge>}
                  <LinkPending href={localePath(lang, link.path)} />
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
