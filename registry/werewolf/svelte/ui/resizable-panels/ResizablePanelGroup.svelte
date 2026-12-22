<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { initialSizes, resizableGroupClassName, resizableGroupKey, resizePair, type ResizableGroupContext, type ResizablePanelGroupProps, type ResizablePanelRegistration } from "."

  let { orientation = "horizontal", onLayout, keyboardStep = 5, class: className, children, ...rest }: ResizablePanelGroupProps = $props()
  let root = $state<HTMLDivElement | null>(null)

  // Panels join as they render, which is document order, so each learns its place from how many came before it.
  let joined = $state<Array<(() => ResizablePanelRegistration) | null>>([])
  let edited = $state<number[] | null>(null)
  const registrations = $derived(joined.filter((panel) => panel !== null).map((panel) => panel()))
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
    registerPanel(panel) {
      const slot = joined.length
      const index = joined.filter((entry) => entry !== null).length
      joined.push(panel)
      edited = null
      return {
        index,
        unregister: () => {
          joined[slot] = null
          edited = null
        },
      }
    },
    handleIndex: () => Math.max(joined.filter((entry) => entry !== null).length - 1, 0),
    group: () => root,
    resize(index, target) {
      edited = resizePair(sizes, index, target, panels)
    },
    commit: () => onLayout?.([...sizes]),
  })
</script>

<div bind:this={root} data-slot="resizable-panel-group" {...rest} data-orientation={orientation} class={cn(resizableGroupClassName, className)}>{@render children?.()}</div>
