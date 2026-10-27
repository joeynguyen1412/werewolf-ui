"use client"

import * as React from "react"
import Link from "next/link"
import { IconArrowRight, IconBolt, IconCheck, IconHeart } from "@tabler/icons-react"

import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { EmptyState } from "@/registry/werewolf/ui/empty-state"
import { Skeleton } from "@/registry/werewolf/ui/skeleton"
import { FavoriteButton } from "@/components/library/favorite-button"
import { readAccountHint } from "@/lib/account-hint"
import { format, getDictionary } from "@/lib/dictionaries"
import { useFavorites, type Favorite } from "@/lib/favorites"
import { localePath, proPath, type Lang } from "@/lib/i18n"

/** The page path of a saved item in a language. Pro items live in the Pro zone, whose language is in its base path. */
export function favoriteHref(entry: Favorite, lang: Lang) {
  if (entry.kind === "pro") return `${proPath(lang)}${entry.path.replace(/^\/pro/, "")}`
  return localePath(lang, entry.path)
}

function useMounted() {
  return React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
}

/** The saved components and Pro items, as cards in two groups. The list lives in this browser only. */
export function FavoritesList({ lang }: { lang: Lang }) {
  const dict = getDictionary(lang)
  const favorites = useFavorites()
  const mounted = useMounted()
  if (!mounted) return <Skeleton shape="control" className="h-64 rounded-container" />
  if (!favorites.length) {
    return (
      <EmptyState
        icon={<IconHeart size={20} />}
        title={dict.library.favoritesEmpty}
        description={dict.library.favoritesEmptyBody}
        action={
          <Button asChild variant="secondary">
            <Link href={localePath(lang, "/components")}>{dict.library.browseComponents}</Link>
          </Button>
        }
        className="rounded-container border border-border bg-background-surface"
      />
    )
  }
  const groups = [
    { id: "components", label: dict.library.componentsGroup, items: favorites.filter((f) => f.kind === "component") },
    { id: "pro", label: dict.library.proGroup, items: favorites.filter((f) => f.kind === "pro") },
  ].filter((group) => group.items.length)
  return (
    <div className="flex flex-col gap-2xl">
      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`favorites-${group.id}`} className="flex flex-col gap-md">
          <h2 id={`favorites-${group.id}`} className="flex items-baseline gap-sm text-heading-3">
            {group.label}
            <span className="font-mono text-sm text-text-secondary">{group.items.length}</span>
          </h2>
          <ul className="grid grid-cols-1 gap-md sm:grid-cols-2 lg:grid-cols-3">
            {group.items.map((entry) => (
              <li key={entry.id} className="flex">
                <FavoriteCard entry={entry} lang={lang} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function FavoriteCard({ entry, lang }: { entry: Favorite; lang: Lang }) {
  const dict = getDictionary(lang)
  const href = favoriteHref(entry, lang)
  // A Pro item is another app on this site, so it is a plain link, not a client route change.
  const LinkTag = entry.kind === "pro" ? "a" : Link
  return (
    <article className="relative flex min-w-0 flex-1 flex-col gap-sm rounded-container border border-border bg-background-surface p-lg transition-control duration-fast ease-standard hover:overlay-hover">
      <div className="flex items-start justify-between gap-sm">
        <h3 className="flex min-w-0 items-center gap-sm text-sm font-medium text-text-primary">
          <LinkTag href={href} className="min-w-0 truncate rounded-element outline-hidden after:absolute after:inset-0 after:content-[''] focus-visible:focus-ring">
            {entry.title}
          </LinkTag>
          <IconArrowRight size={16} className="shrink-0 text-icon-secondary" aria-hidden />
        </h3>
        <FavoriteButton
          entry={entry}
          saveLabel={format(dict.library.save, { name: entry.title })}
          removeLabel={format(dict.library.remove, { name: entry.title })}
          size="sm"
          className="relative z-base"
        />
      </div>
      <p className="line-clamp-2 min-h-[2lh] text-sm text-text-secondary">{entry.description}</p>
      {entry.kind === "pro" && <ProBadge />}
    </article>
  )
}

const noSubscribe = () => () => {}
const readAccess = () => {
  const hint = readAccountHint()
  return hint?.status === "signed-in" && hint.access
}

/** As on the Pro cards: pink before Pro is bought, green with a check after (Joey, 2026-10-27). */
function ProBadge() {
  const access = React.useSyncExternalStore(noSubscribe, readAccess, () => false)
  return access ? (
    <Badge variant="success" className="self-start">
      <IconCheck size={12} aria-hidden="true" />
      Pro
    </Badge>
  ) : (
    <Badge variant="pink" className="self-start">
      <IconBolt size={12} aria-hidden="true" />
      Pro
    </Badge>
  )
}
