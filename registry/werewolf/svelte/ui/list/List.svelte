<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { listKey, listRootClassName, listVariantClassNames, type ListContext, type ListProps } from "."

  let { label, variant = "grouped", selectionMode = false, class: className, children, ...rest }: ListProps = $props()

  type Row = { element: () => Element | null }
  let root = $state<HTMLUListElement | null>(null)
  let rows = $state.raw<Row[]>([])
  let moved = $state(0)
  // Rows are inserted and reordered after the first render without joining again.
  $effect(() => {
    if (!root) return
    const observer = new MutationObserver(() => moved++)
    observer.observe(root, { childList: true })
    return () => observer.disconnect()
  })
  const isBefore = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
  setContext<ListContext>(listKey, {
    get selectionMode() {
      return selectionMode
    },
    get variant() {
      return variant
    },
    register(element) {
      const row = { element }
      rows = [...rows, row]
      return {
        // From the page once the row is on it. Before that, and on the server, rows join in the order they are drawn.
        get first() {
          void moved
          const own = element()
          if (!own) return rows[0] === row
          return !rows.some((other) => other !== row && other.element() && isBefore(other.element()!, own))
        },
        unregister: () => {
          rows = rows.filter((other) => other !== row)
        },
      }
    },
  })
</script>

<ul bind:this={root} data-slot="list" {...rest} data-variant={variant} aria-label={label} class={cn(listRootClassName, listVariantClassNames[variant], className)}>
  {@render children?.()}
</ul>
