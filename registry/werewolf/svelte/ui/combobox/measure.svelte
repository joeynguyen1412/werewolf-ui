<script module lang="ts">
  import { mount, unmount, untrack, type Snippet } from "svelte"

  import Measure from "./measure.svelte"

  /** The words a snippet draws, read by drawing it once off the page. In the browser only; on the server it is "". */
  export function snippetText(snippet: Snippet): string {
    if (typeof document === "undefined") return ""
    const host = document.createElement("div")
    const instance = mount(Measure, { target: host, props: { snippet } })
    const text = host.textContent ?? ""
    unmount(instance)
    return text
  }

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
</script>

<script lang="ts">
  let { snippet }: { snippet: Snippet } = $props()
</script>

{@render snippet()}
