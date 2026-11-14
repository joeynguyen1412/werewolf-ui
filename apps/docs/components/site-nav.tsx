"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/registry/werewolf/lib/utils"
import { LinkPending } from "@/components/nav-pending"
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
  const { path } = parsePathname(publicPath(usePathname() ?? "/"))
  const list = React.useRef<HTMLUListElement>(null)
  const [pill, setPill] = React.useState<{ x: number; width: number } | null>(null)

  React.useLayoutEffect(() => {
    const ul = list.current
    const active = ul?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!ul || !active) {
      setPill(null)
      return
    }
    const measure = () => {
      if (active.offsetWidth === 0) return
      setPill({ x: active.offsetLeft, width: active.offsetWidth })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(ul)
    observer.observe(active)
    return () => observer.disconnect()
  }, [path])

  return (
    <nav aria-label={label} className={className}>
      <ul ref={list} className="relative flex flex-col gap-xs md:flex-row md:items-center md:rounded-[calc(var(--radius-element)+var(--spacing-2xs))] md:border md:border-border md:bg-background-sunken md:in-data-[theme=light]:bg-background-gray md:p-2xs">
        {pill && (
          <li role="presentation" aria-hidden className="contents">
            <span
              data-slot="site-nav-pill"
              className="pointer-events-none absolute inset-y-2xs start-0 hidden rounded-element bg-background-raised shadow-low transition-[translate,width] duration-medium ease-standard motion-reduce:transition-none md:block"
              style={{ width: pill.width, translate: `${pill.x}px 0` }}
            />
          </li>
        )}
        {siteLinks(lang, dict).map((link) => {
          const current = path === link.match || path.startsWith(`${link.match}/`)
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
