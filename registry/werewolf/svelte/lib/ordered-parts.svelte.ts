import { untrack } from "svelte"

type Part<T> = { read: () => T; marker: () => Element | undefined }

/**
 * What the parts written inside a component list, in the order they stand in the page: an option added in front, or an
 * each block that sorts again, moves its part's marker, and the list follows. A part draws only that hidden marker.
 * Give `host` to the element around the parts. Parts nested in a part take `moved` from the list above them.
 */
export function orderedParts<T>(moved?: () => number) {
  let parts = $state.raw<Part<T>[]>([])
  // Parts leave in a teardown, which reads state as it was before the change, so parts that arrived with it would be
  // lost. The list is kept here and handed to the state.
  let all: Part<T>[] = []
  let own = $state(0)
  const version = moved ?? (() => own)
  const list = $derived.by(() => {
    void version()
    const placed = parts.map((part) => ({ part, marker: part.marker() }))
    // On the server, and until the page has drawn them all, they come in the order they were written.
    if (placed.some(({ marker }) => !marker)) return parts
    return placed
      .sort((a, b) => (a.marker!.compareDocumentPosition(b.marker!) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .map(({ part }) => part)
  })
  return {
    get list() {
      return list.map((part) => part.read())
    },
    moved: version,
    register(read: () => T, marker: () => Element | undefined) {
      const part = { read, marker }
      untrack(() => (parts = all = [...all, part]))
      return () => untrack(() => (parts = all = all.filter((entry) => entry !== part)))
    },
    host(element: HTMLElement) {
      const observer = new MutationObserver(() => own++)
      observer.observe(element, { childList: true, subtree: true })
      return () => observer.disconnect()
    },
  }
}
