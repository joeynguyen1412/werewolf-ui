<script lang="ts">
  import { getContext } from "svelte"
  import { createAttachmentKey } from "svelte/attachments"

  import { Checkbox } from "@/registry/werewolf/svelte/ui/checkbox"
  import { tableSelectionKey, type TableSelectCheckboxProps, type TableSelectionContext } from "."

  let { "aria-label": ariaLabel = "Select all rows", disabled, class: className, ...aria }: TableSelectCheckboxProps = $props()
  const selection = getContext<TableSelectionContext | undefined>(tableSelectionKey)
  if (!selection) throw new Error("TableSelectAll must be inside a TableSelection")

  // Every row on screen picked: on. Some: partly on. A press on partly on picks the rest, a press on on clears them.
  const checked = $derived.by(() => {
    const onScreen = [...selection.rows.keys()]
    const picked = onScreen.filter((v) => selection.value.includes(v)).length
    return onScreen.length > 0 && picked === onScreen.length ? true : picked > 0 ? ("indeterminate" as const) : false
  })
  function toggle() {
    const onScreen = [...selection!.rows.keys()]
    const value = selection!.value
    selection!.setValue(checked === true ? value.filter((v) => !selection!.rows.has(v)) : [...value, ...onScreen.filter((v) => !value.includes(v))])
  }
  // The bar's Clear selection hands focus back to this box.
  const box = {
    [createAttachmentKey()]: (element: HTMLElement) => {
      selection.selectAll = element
      return () => {
        if (selection.selectAll === element) selection.selectAll = null
      }
    },
  }
</script>

<Checkbox {...aria} {...box} data-slot="table-select-all" aria-label={ariaLabel} {checked} disabled={disabled || selection.rows.size === 0} class={className} onCheckedChange={toggle} />
