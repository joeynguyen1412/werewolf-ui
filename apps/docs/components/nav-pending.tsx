"use client"

import * as React from "react"
import { useLinkStatus } from "next/link"
import { usePathname } from "next/navigation"

import { SkeletonGroup, useSkeletonDelay } from "@/registry/werewolf/ui/skeleton"
import { parsePathname } from "@/lib/i18n"
import { ComponentPageSkeleton, DocPageSkeleton } from "@/components/page-skeletons"

// Route changes on the docs site never blank the page. Links are prefetched (in view and on hover), so most changes
// are instant. When one is not ready yet, the page on screen stays, marked busy; only if the next page takes longer
// than 150ms does a skeleton in the layout of that page take its place, and then for at least 300ms
// (useSkeletonDelay), so a fast change never flashes a skeleton and a slow one never blinks.
//
// A route loading file would swap the page out the moment a link is clicked, before the 150ms are up, so the docs
// use this instead. Every docs page is static, so a first visit never needs a loading state.

type NavPending = { href: string | null; report: (href: string, pending: boolean) => void }

const NavPendingContext = React.createContext<NavPending>({ href: null, report: () => {} })

export function NavPendingProvider({ children }: { children: React.ReactNode }) {
  const [href, setHref] = React.useState<string | null>(null)
  const report = React.useCallback((target: string, pending: boolean) => {
    setHref((current) => (pending ? target : current === target ? null : current))
  }, [])
  const value = React.useMemo(() => ({ href, report }), [href, report])
  return <NavPendingContext.Provider value={value}>{children}</NavPendingContext.Provider>
}

/** Put inside a next/link: tells the content area that this link's page is on its way. Renders nothing. */
export function LinkPending({ href }: { href: string }) {
  const { pending } = useLinkStatus()
  const { report } = React.useContext(NavPendingContext)
  React.useEffect(() => {
    report(href, pending)
  }, [href, pending, report])
  React.useEffect(() => () => report(href, false), [href, report])
  return null
}

/**
 * The href of the page on its way, or null. The docs navs mark it current at once, so their indicator moves on the
 * click instead of when the page arrives; a dropped change clears it, and the mark moves back to the page on screen.
 */
export function usePendingHref() {
  return React.useContext(NavPendingContext).href
}

/** Which skeleton stands in for the page a link goes to. */
export function skeletonKind(href: string): "component" | "doc" {
  const { path } = parsePathname(href)
  return /^\/components\/[^/]+$/.test(path) ? "component" : "doc"
}

/** Whether the reader asked for reduced motion. Without matchMedia (no layout, tests) nothing animates. */
function reducedMotion() {
  return typeof window.matchMedia !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/** A duration custom property (`250ms` or `.25s`) in milliseconds, or 0 when it is not set. */
function durationMs(style: CSSStyleDeclaration, name: string) {
  const value = style.getPropertyValue(name).trim()
  const number = Number.parseFloat(value)
  if (!Number.isFinite(number)) return 0
  return value.endsWith("ms") ? number : number * 1000
}

// While the next page loads, the page on screen dims to opacity-pending over duration-medium (DESIGN.md 11, Loading)
// and comes back over duration-fast. revealed: the page is coming back from behind a skeleton and fades in over
// duration-medium. The fades are behind motion-safe:, so under reduced motion every change is one step.
const navContentClassName = [
  "transition-none motion-safe:transition-opacity duration-fast ease-standard",
  "data-pending:opacity-pending data-pending:duration-medium",
  "data-revealed:duration-medium motion-safe:data-revealed:starting:opacity-0",
].join(" ")

// The skeleton fades in; leaving, it lies over the arriving page and fades out one step faster (animate-exit-fade). The
// leaving copy hangs from a zero-height box above the page, so the page's own containing block stays what it was.
const navSkeletonClassName = "transition-none motion-safe:transition-opacity duration-medium ease-standard motion-safe:starting:opacity-0"
const navSkeletonLeavingClassName = "pointer-events-none relative h-0"
const navSkeletonLeavingLayerClassName = "absolute inset-x-0 top-0 animate-exit-fade"

/**
 * The docs content area. Keeps the current page while the next one loads, dimmed; after 150ms shows the next page's
 * skeleton in its place, for at least 300ms. The new page renders underneath and fades in as the skeleton goes. A page
 * that arrives with no skeleton fades in and rises a little, so a change of page never swaps in one frame.
 */
export function NavPendingContent({ loadingLabel, children }: { loadingLabel: string; children: React.ReactNode }) {
  const { href } = React.useContext(NavPendingContext)
  const showSkeleton = useSkeletonDelay(href !== null)
  // The skeleton keeps the layout of the page that was asked for, also during its last milliseconds on screen.
  const [target, setTarget] = React.useState<string | null>(null)
  if (href !== null && href !== target) setTarget(href)
  // revealed only after a skeleton: the page's first paint never fades in. leaving: the skeleton's fade out.
  const [revealed, setRevealed] = React.useState(false)
  const [leaving, setLeaving] = React.useState(false)
  const [wasShown, setWasShown] = React.useState(false)
  if (showSkeleton !== wasShown) {
    setWasShown(showSkeleton)
    if (showSkeleton) {
      setRevealed(true)
      setLeaving(false)
    } else setLeaving(!reducedMotion())
  }
  const kind = skeletonKind(target ?? "/docs")

  const content = React.useRef<HTMLDivElement>(null)
  const pathname = usePathname()
  const shownPath = React.useRef(pathname)
  React.useLayoutEffect(() => {
    if (shownPath.current === pathname) return
    shownPath.current = pathname
    const node = content.current
    // Behind a skeleton the page comes back with the reveal fade instead.
    if (!node || node.hidden || typeof node.animate !== "function" || reducedMotion()) return
    const style = getComputedStyle(node)
    const duration = durationMs(style, "--duration-medium")
    if (!duration) return
    const rise = style.getPropertyValue("--spacing-sm").trim()
    node.animate(
      [
        { opacity: 0, translate: rise ? `0 ${rise}` : "0 0" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration, easing: style.getPropertyValue("--ease-enter").trim() || "ease-out" }
    )
  }, [pathname])

  const skeleton = (
    <SkeletonGroup label={loadingLabel}>
      {kind === "component" ? <ComponentPageSkeleton /> : <DocPageSkeleton />}
    </SkeletonGroup>
  )
  // animationend can be missed (a background tab, an interrupted animation), so a timer ends the fade as well.
  React.useEffect(() => {
    if (!leaving) return
    const fast = content.current ? durationMs(getComputedStyle(content.current), "--duration-fast") : 0
    const timer = setTimeout(() => setLeaving(false), fast + 100)
    return () => clearTimeout(timer)
  }, [leaving])

  return (
    <>
      {leaving && (
        <div aria-hidden data-slot="nav-skeleton-leaving" className={navSkeletonLeavingClassName}>
          <div
            className={navSkeletonLeavingLayerClassName}
            onAnimationEnd={(event) => {
              if (event.target === event.currentTarget) setLeaving(false)
            }}
          >
            {skeleton}
          </div>
        </div>
      )}
      <div
        ref={content}
        data-slot="nav-content"
        aria-busy={href !== null || undefined}
        data-pending={(href !== null && !showSkeleton) || undefined}
        data-revealed={revealed || undefined}
        hidden={showSkeleton}
        className={navContentClassName}
      >
        {children}
      </div>
      {showSkeleton && (
        <div data-slot="nav-skeleton" className={navSkeletonClassName}>
          {skeleton}
        </div>
      )}
    </>
  )
}
