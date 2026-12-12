"use client"

import * as React from "react"
import { useLinkStatus } from "next/link"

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

/**
 * The docs content area. Keeps the current page while the next one loads; after 150ms shows the next page's skeleton
 * in its place, for at least 300ms. The new page renders underneath and shows once the skeleton goes.
 */
export function NavPendingContent({ loadingLabel, children }: { loadingLabel: string; children: React.ReactNode }) {
  const { href } = React.useContext(NavPendingContext)
  const showSkeleton = useSkeletonDelay(href !== null)
  // The skeleton keeps the layout of the page that was asked for, also during its last milliseconds on screen.
  const [target, setTarget] = React.useState<string | null>(null)
  if (href !== null && href !== target) setTarget(href)
  const kind = skeletonKind(target ?? "/docs")
  return (
    <>
      <div data-slot="nav-content" aria-busy={href !== null || undefined} hidden={showSkeleton}>
        {children}
      </div>
      {showSkeleton && (
        <SkeletonGroup label={loadingLabel}>
          {kind === "component" ? <ComponentPageSkeleton /> : <DocPageSkeleton />}
        </SkeletonGroup>
      )}
    </>
  )
}
