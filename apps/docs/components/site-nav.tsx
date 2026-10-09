"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/ui/badge"
import { LinkPending } from "@/components/nav-pending"
import type { Dictionary } from "@/lib/dictionaries"
import { localePath, parsePathname, type Lang } from "@/lib/i18n"

const linkClassName = [
  "inline-flex h-element-md items-center gap-sm rounded-element px-md font-sans text-md font-medium text-text-secondary",
  "transition-[color,background-color] duration-fast ease-standard",
  "outline-hidden hover:overlay-hover hover:text-text-primary focus-visible:focus-ring",
  "aria-[current=page]:text-text-primary",
].join(" ")

/** The sections of the site, in header order. Features and Pricing are coming soon and still open their pages. */
export function siteLinks(dict: Dictionary["header"]) {
  return [
    {
      path: "/docs/installation",
      match: "/docs",
      label: dict.docs,
      soon: false,
    },
    {
      path: "/components",
      match: "/components",
      label: dict.components,
      soon: false,
    },
    { path: "/features", match: "/features", label: dict.features, soon: true },
    { path: "/pricing", match: "/pricing", label: dict.pricing, soon: true },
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
        {siteLinks(dict).map((link) => {
          const current = path === link.match || path.startsWith(`${link.match}/`)
          return (
            <li key={link.path}>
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
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
