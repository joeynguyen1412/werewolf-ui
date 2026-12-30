import type * as React from "react"
import Link from "next/link"

import { Button } from "@/registry/werewolf/ui/button"
import { BLOG_PATH } from "@/lib/blog-path"
import { getDictionary } from "@/lib/dictionaries"
import { localePath, proPath, type Lang } from "@/lib/i18n"
import { AccountSlot } from "./account-slot"
import { HeaderSearch } from "./header-search"
import { LogoMark } from "./logo-mark"
import { MobileMenu } from "./mobile-menu"
import { BreakpointSlot } from "./breakpoint-slot"
import { GithubButton } from "./github-button"
import type { SearchPaletteGroup } from "./search-palette"
import { SiteHeaderFrame } from "./site-header-frame"
import { MegaNav } from "./mega-nav"
import { groupSlug } from "@/lib/group-icons"
import type { ZoneMenu } from "@/lib/zone-menu"
import { COMPONENT_GROUPS, componentHref, componentsIn, navFor } from "@/lib/nav"

export type SiteHeaderProps = {
  lang: Lang
  searchGroups: SearchPaletteGroup[]
  proAccounts?: boolean
  /** The connected Pro zone's menu. Without it, "Pro" stays a plain link. */
  proMenu?: ZoneMenu | null
  account?: React.ReactNode
  cta?: React.ReactNode
}

export function SiteHeader({ lang, searchGroups, proAccounts = false, proMenu = null, account, cta }: SiteHeaderProps) {
  const dict = getDictionary(lang)
  const componentsIndex = localePath(lang, "/components")
  const actions = (
    <>
      <HeaderSearch groups={searchGroups} labels={{ ...dict.search, placeholder: proMenu ? dict.search.placeholderPro : dict.search.placeholder }} />
      <GithubButton variant="ghost" />
      {account === undefined ? <AccountSlot lang={lang} enabled={proAccounts} dict={dict.account} /> : account}
      {cta === undefined ? (
        <Button asChild size="md" variant="glossy" className="hidden sm:inline-flex">
          <Link href={localePath(lang, "/docs/installation")}>{dict.header.getStarted}</Link>
        </Button>
      ) : (
        cta
      )}
    </>
  )
  const nav = (
    <MegaNav
      lang={lang}
      label={dict.site.mainNavigation}
      home={{ href: localePath(lang, "/"), label: dict.site.name }}
      docs={{ label: dict.header.docs, groups: navFor(lang, dict) }}
      components={{
        label: dict.header.components,
        all: { label: dict.library.allComponents, href: componentsIndex },
        groups: COMPONENT_GROUPS.map((group) => {
          const items = componentsIn(group)
          return {
            group,
            label: dict.groups[group],
            href: `${componentsIndex}#group-${groupSlug(group)}`,
            items: items.map((c) => ({ title: c.title, href: componentHref(c.name, lang) })),
          }
        }),
      }}
      pro={{
        label: dict.header.pro,
        href: proPath(lang),
        menu: proMenu && { ...proMenu, buy: { label: dict.header.getPro, href: localePath(lang, "/pricing") } },
      }}
      blog={{ label: dict.header.blog, href: localePath(lang, BLOG_PATH), match: BLOG_PATH }}
      actions={<BreakpointSlot at="md-up">{actions}</BreakpointSlot>}
    />
  )
  return (
    <SiteHeaderFrame center={nav}>
      <div
        data-slot="site-header-row"
        className="flex min-h-14 min-w-0 flex-wrap items-center gap-x-md gap-y-sm px-md py-sm"
      >
        <MobileMenu lang={lang} dict={dict} />
        <Link
          href={localePath(lang, "/")}
          // 32px tall: the ::before reaches size-target-min on touch (44px), like Button.
          className="relative flex items-center gap-sm justify-self-start md:hidden rounded-element font-mono text-sm text-text-primary outline-hidden focus-visible:focus-ring before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2"
        >
          <LogoMark followRadius className="size-8" />
          {dict.site.name}
        </Link>
        <div className="ms-auto flex min-w-0 flex-wrap items-center justify-end gap-sm md:hidden">
          <BreakpointSlot at="below-md">{actions}</BreakpointSlot>
        </div>
      </div>
    </SiteHeaderFrame>
  )
}
