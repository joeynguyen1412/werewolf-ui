<script lang="ts">
  import { setContext, untrack } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { initialSizes, resizableGroupClassName, resizableGroupKey, resizePair, type ResizableGroupContext, type ResizablePanelGroupProps, type ResizablePanelRegistration } from "."

  let { orientation = "horizontal", onLayout, keyboardStep = 5, class: className, children, ...rest }: ResizablePanelGroupProps = $props()
  let root = $state<HTMLDivElement | null>(null)

  type Joined = { panel: () => ResizablePanelRegistration; element: () => Element | undefined }
  let joined = $state.raw<Joined[]>([])
  let moved = $state(0)
  const isBefore = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
  // Panels take their place from the page, so one added in front comes first. Until the page has them all (on the server,
  // and on the first render) they stand in the order they joined, which is the same.
  const ordered = $derived.by(() => {
    void moved
    const placed = joined.map((entry) => ({ entry, element: entry.element() }))
    if (placed.some(({ element }) => !element)) return joined
    return placed.sort((a, b) => (isBefore(a.element!, b.element!) ? -1 : 1)).map(({ entry }) => entry)
  })
  $effect(() => {
    if (!root) return
    const observer = new MutationObserver(() => moved++)
    observer.observe(root, { childList: true, subtree: true })
    return () => observer.disconnect()
  })
  let edited = $state<number[] | null>(null)
  const registrations = $derived(ordered.map(({ panel }) => panel()))
  const panels = $derived(registrations.map(({ id, minSize, maxSize }) => ({ id, minSize, maxSize })))
  const sizes = $derived(edited && edited.length === registrations.length ? edited : initialSizes(registrations.map((panel) => panel.defaultSize)))

  setContext<ResizableGroupContext>(resizableGroupKey, {
    get orientation() {
      return orientation
    },
    get sizes() {
      return sizes
    },
    get panels() {
      return panels
    },
    get keyboardStep() {
      return keyboardStep
    },
    registerPanel(panel, element) {
      const entry = { panel, element }
      untrack(() => (joined = [...joined, entry]))
      edited = null
      return {
        index: () => ordered.indexOf(entry),
        unregister: () => {
          untrack(() => (joined = joined.filter((other) => other !== entry)))
          edited = null
        },
      }
    },
    handleIndex: (handle) => {
      if (!handle) return Math.max(untrack(() => joined.length) - 1, 0)
      void moved
      return ordered.filter(({ element }) => element() && isBefore(element()!, handle)).length - 1
    },
    group: () => root,
    resize(index, target) {
      edited = resizePair(sizes, index, target, panels)
    },
    commit: () => onLayout?.([...sizes]),
  })
</script>

<div bind:this={root} data-slot="resizable-panel-group" {...rest} data-orientation={orientation} class={cn(resizableGroupClassName, className)}>{@render children?.()}</div>
