"use client"

import * as React from "react"
import Link from "next/link"
import { IconArrowRight, IconBolt, IconCheck, IconHeart } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"

import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { EmptyState } from "@/registry/werewolf/ui/empty-state"
import { Skeleton } from "@/registry/werewolf/ui/skeleton"
import { ComponentCard } from "@/app/[lang]/(library)/components/component-cards"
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
            {group.items.map((entry) =>
              entry.kind === "component" ? (
                <ComponentCard
                  key={entry.id}
                  name={entry.id.replace(/^component:/, "")}
                  title={entry.title}
                  description={entry.description}
                  lang={lang}
                  showAgain={dict.index.showAgain}
                  className="flex [&>article]:flex-1"
                />
              ) : (
                <li key={entry.id} className="flex">
                  <ProCard entry={entry} lang={lang} />
                </li>
              ),
            )}
          </ul>
        </section>
      ))}
    </div>
  )
}

/**
 * A saved Pro item drawn as on the Pro library: its live screen on top, then its name, an arrow, the summary and the
 * Pro badge. The screen is the Pro zone's own thumbnail render, on this same origin, so the docs load none of its code.
 */
function ProCard({ entry, lang }: { entry: Favorite; lang: Lang }) {
  const dict = getDictionary(lang)
  const href = favoriteHref(entry, lang)
  const thumbnail = `${proPath(lang)}/render${entry.path.replace(/^\/pro/, "")}?thumbnail=1`
  return (
    <article className="group relative isolate flex min-w-0 flex-1 flex-col overflow-hidden rounded-container border border-border bg-background-surface transition-control duration-fast ease-standard hover:shadow-med">
      <div className="relative order-2 flex flex-1 flex-col gap-xs p-lg transition-control duration-fast ease-standard group-hover:overlay-hover">
        <h3 className="flex items-center justify-between gap-sm text-sm font-medium text-text-primary">
          {/* A Pro item is another app on this site, so it is a plain link, not a client route change. */}
          <a href={href} className="min-w-0 truncate rounded-element outline-hidden after:absolute after:inset-0 after:content-[''] focus-visible:focus-ring">
            {entry.title}
          </a>
          <IconArrowRight size={16} className="shrink-0 text-icon-secondary" aria-hidden />
        </h3>
        <p className="line-clamp-2 min-h-[2lh] text-sm text-text-secondary">{entry.description}</p>
        <div className="flex min-h-element-sm items-center gap-sm pt-xs">
          <ProBadge />
          {entry.category && <span className="min-w-0 flex-1 truncate text-sm text-text-secondary">{entry.category}</span>}
        </div>
      </div>
      <span className="relative order-1 block aspect-[16/10] overflow-hidden border-b border-border bg-background-page">
        <ScreenThumbnail src={thumbnail} />
      </span>
      <FavoriteButton
        entry={entry}
        saveLabel={format(dict.library.save, { name: entry.title })}
        removeLabel={format(dict.library.remove, { name: entry.title })}
        size="sm"
        className="absolute end-md top-md z-sticky"
      />
    </article>
  )
}

// The width a Pro screen lays out at before it scales into the card, so the thumbnail shows the desktop layout.
const SCREEN_WIDTH = 1280

/** A scaled-down, inert render of a page: a picture, hidden from assistive technology and out of the tab order. */
function ScreenThumbnail({ src }: { src: string }) {
  const boxRef = React.useRef<HTMLSpanElement>(null)
  const [stage, setStage] = React.useState({ scale: 0, height: 0 })
  const [loaded, setLoaded] = React.useState(false)
  React.useLayoutEffect(() => {
    const box = boxRef.current
    if (!box) return
    const update = () => {
      const scale = box.clientWidth / SCREEN_WIDTH
      setStage({ scale, height: scale ? box.clientHeight / scale : 0 })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(box)
    return () => observer.disconnect()
  }, [])
  return (
    <span ref={boxRef} aria-hidden className="relative block size-full overflow-hidden">
      {stage.scale > 0 && (
        <iframe
          src={src}
          title=""
          tabIndex={-1}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          className={cn(
            "pointer-events-none absolute start-0 top-0 origin-top-left border-0 opacity-0 transition-none motion-safe:transition-opacity duration-medium ease-enter",
            loaded && "opacity-100",
          )}
          style={{ width: SCREEN_WIDTH, height: stage.height, transform: `scale(${stage.scale})` }}
        />
      )}
    </span>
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
    <Badge variant="success">
      <IconCheck size={12} aria-hidden="true" />
      Pro
    </Badge>
  ) : (
    <Badge variant="pink">
      <IconBolt size={12} aria-hidden="true" />
      Pro
    </Badge>
  )
}
