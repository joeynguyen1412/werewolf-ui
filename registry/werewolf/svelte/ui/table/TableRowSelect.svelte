<script lang="ts">
  import { getContext } from "svelte"

  import { Checkbox } from "@/registry/werewolf/svelte/ui/checkbox"
  import { tableSelectionKey, type TableRowSelectProps, type TableSelectionContext } from "."

  // The row's checkbox. Its row takes the muted accent through :has() on TableRow, so TableRow needs no prop.
  let { value: rowValue, label, "aria-label": ariaLabel, disabled, class: className, ...aria }: TableRowSelectProps = $props()
  const selection = getContext<TableSelectionContext | undefined>(tableSelectionKey)
  if (!selection) throw new Error("TableRowSelect must be inside a TableSelection")
  // Rows register once they mount, so the server and the first render show no bar.
  $effect(() => selection.register(rowValue, label))
  const checked = $derived(selection.value.includes(rowValue))
</script>

<Checkbox
  {...aria}
  data-slot="table-row-select"
  aria-label={ariaLabel ?? `Select ${label}`}
  {checked}
  {disabled}
  class={className}
  onCheckedChange={(next) => selection.setValue(next === true ? [...selection.value, rowValue] : selection.value.filter((v) => v !== rowValue))}
/>
