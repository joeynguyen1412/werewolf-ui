"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/registry/werewolf/lib/utils"
import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/lib/indicator"
import { LinkPending, usePendingHref } from "@/components/nav-pending"
import { BLOG_PATH } from "@/lib/blog-path"
import type { Dictionary } from "@/lib/dictionaries"
import { localePath, parsePathname, proPath, writeLangCookie, type Lang } from "@/lib/i18n"
import { publicPath } from "@/lib/site-zone"

const linkClassName = [
  "inline-flex h-element-md items-center gap-sm rounded-element px-md font-sans text-sm font-medium text-text-secondary",
  "transition-control duration-fast ease-standard",
  "outline-hidden hover:overlay-hover hover:text-text-primary focus-visible:focus-ring",
  "aria-[current=page]:text-text-primary",
].join(" ")

export function siteLinks(lang: Lang, dict: Dictionary["header"]) {
  return [
    {
      path: "/docs/introduction",
      match: "/docs",
      label: dict.docs,
      zone: false,
    },
    {
      path: "/components",
      match: "/components",
      label: dict.components,
      zone: false,
    },
    { path: proPath(lang), match: "/pro", label: dict.pro, zone: true },
    { path: BLOG_PATH, match: BLOG_PATH, label: dict.blog, zone: false },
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
  const { path: route } = parsePathname(publicPath(usePathname() ?? "/"))
  const links = siteLinks(lang, dict)
  const inSection = (link: (typeof links)[number], at: string) => at === link.match || at.startsWith(`${link.match}/`)
  // A page on its way is current at once, so the pill moves on the click; a dropped change moves it back.
  const pending = usePendingHref()
  const next = pending === null ? null : parsePathname(pending).path
  const path = next !== null && links.some((link) => !link.zone && inSection(link, next)) ? next : route
  const list = React.useRef<HTMLUListElement>(null)
  // Measured from the current link. Hidden below md, where the links stack and the current one keeps its own color.
  const { box: pill, slide } = useIndicatorBox(list, { selected: '[aria-current="page"]', items: "a" })

  return (
    <nav aria-label={label} className={className}>
      <ul ref={list} className="relative flex flex-col gap-xs md:flex-row md:items-center md:rounded-[calc(var(--radius-element)+var(--spacing-2xs))] md:border md:border-border md:bg-background-sunken md:in-data-[theme=light]:bg-background-gray md:p-2xs">
        {pill && (
          <li role="presentation" aria-hidden className="contents">
            <span
              data-slot="site-nav-pill"
              className="pointer-events-none absolute inset-y-2xs left-0 hidden rounded-element bg-background-raised shadow-low transition-none motion-safe:transition-[translate,width] duration-seat ease-seat md:block"
              style={indicatorStyle(pill, slide, "x")}
            />
          </li>
        )}
        {links.map((link) => {
          const current = inSection(link, path)
          return (
            <li key={link.path}>
              {link.zone ? (
                <a
                  href={link.path}
                  className={cn(linkClassName, "relative")}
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
                  className={cn(linkClassName, "relative")}
                  onClick={onNavigate}
                >
                  {link.label}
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
