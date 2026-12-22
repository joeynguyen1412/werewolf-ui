<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { listKey, listRootClassName, listVariantClassNames, type ListContext, type ListProps } from "."

  let { label, variant = "grouped", selectionMode = false, class: className, children, ...rest }: ListProps = $props()

  // Rows join in document order; a row that leaves gives its place back.
  let rows = $state.raw<number[]>([])
  let joined = 0
  setContext<ListContext>(listKey, {
    get selectionMode() {
      return selectionMode
    },
    get variant() {
      return variant
    },
    register() {
      const token = joined++
      rows = [...rows, token]
      return {
        get index() {
          return rows.indexOf(token)
        },
        unregister: () => {
          rows = rows.filter((row) => row !== token)
        },
      }
    },
  })
</script>

<ul {...rest} data-slot="list" data-variant={variant} aria-label={label} class={cn(listRootClassName, listVariantClassNames[variant], className)}>
  {@render children?.()}
</ul>
