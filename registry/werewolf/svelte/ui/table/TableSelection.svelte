<script lang="ts">
  import { setContext } from "svelte"
  import { SvelteMap } from "svelte/reactivity"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { tableSelectionClassName, tableSelectionCountText, tableSelectionKey, type TableSelectionContext, type TableSelectionProps } from "."

  let { value = $bindable(), defaultValue = [], onValueChange, class: className, children, ...rest }: TableSelectionProps = $props()
  // svelte-ignore state_referenced_locally
  let own = $state.raw<string[]>([...defaultValue])
  const current = $derived(value ?? own)

  // The rows on screen, in the order they registered: value -> label.
  const rows = new SvelteMap<string, string>()
  let selectAll = $state<HTMLElement | null>(null)

  setContext<TableSelectionContext>(tableSelectionKey, {
    get value() {
      return current
    },
    setValue(next) {
      // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
      own = []
      value = next
      onValueChange?.(next)
    },
    rows,
    register(rowValue, label) {
      rows.set(rowValue, label)
      return () => {
        if (rows.get(rowValue) === label) rows.delete(rowValue)
      }
    },
    get selectAll() {
      return selectAll
    },
    set selectAll(element) {
      selectAll = element
    },
  })
</script>

<div data-slot="table-selection" {...rest} class={cn(tableSelectionClassName, className)}>
  {@render children?.()}
  <!-- Persistent, so a count that changes is read out; a region that mounts with its text often is not. -->
  <p role="status" class="sr-only">{current.length > 0 && rows.size > 0 ? tableSelectionCountText(current.length, rows.size) : ""}</p>
</div>
