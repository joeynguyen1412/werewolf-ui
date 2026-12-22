import { getContext, onMount, setContext } from "svelte"

import { DESKTOP_QUERY, sidebarKey, type SidebarContextValue } from "."

// Without matchMedia (tests, old runtimes) the desktop behavior wins. The server and the first client render also
// assume desktop; the small-screen look is drawn by CSS until the real width is read, so nothing moves at hydration.
export function useDesktop(): { readonly current: boolean } {
  let desktop = $state(true)
  onMount(() => {
    if (!window.matchMedia) return
    const query = window.matchMedia(DESKTOP_QUERY)
    const update = () => (desktop = query.matches)
    update()
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  })
  return {
    get current() {
      return desktop
    },
  }
}

export function useSidebar(): SidebarContextValue {
  const context = getContext<SidebarContextValue | undefined>(sidebarKey)
  if (!context) throw new Error("useSidebar must be used within a SidebarProvider")
  return context
}

/** The header, content and footer read the rail without requiring a provider, so they still render on their own. */
export function readSidebar(): SidebarContextValue | undefined {
  return getContext<SidebarContextValue | undefined>(sidebarKey)
}

/** The sidebar as the parts below read it, with a few values of their own: the column's rail, the Sheet's surface. */
export function scopeSidebar(values: () => Partial<SidebarContextValue>) {
  const outer = useSidebar()
  setContext<SidebarContextValue>(
    sidebarKey,
    new Proxy(outer, {
      get(target, key) {
        const own = values()
        return key in own ? own[key as keyof SidebarContextValue] : target[key as keyof SidebarContextValue]
      },
    }),
  )
}
