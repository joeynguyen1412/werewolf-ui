<script lang="ts">
  import { getContext, onDestroy } from "svelte"

  import { sortableListKey, type SortableListContext, type SortableListItemProps } from "."

  // Draws nothing here: SortableList draws the row, in the list's order.
  let { value, label, disabled, class: className, children, ...attributes }: SortableListItemProps = $props()
  const list = getContext<SortableListContext | undefined>(sortableListKey)
  if (!list) throw new Error("SortableListItem must be used inside SortableList")
  let marker = $state<HTMLElement>()
  onDestroy(list.register(() => ({ value, label, disabled, class: className, attributes, children }), () => marker))
</script>

<span hidden bind:this={marker}></span>
