<script lang="ts">
  import { DropdownMenu as MenuPrimitive } from "bits-ui"
  import IconCheck from "@tabler/icons-svelte-runes/icons/check"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { dropdownMenuIndicatorClassName, dropdownMenuInsetClassName, dropdownMenuItemClassName, type DropdownMenuCheckboxItemProps } from "."

  // The indicator's slot stays in place when the item is off, so checked and unchecked labels line up.
  let { checked = $bindable(), indeterminate = $bindable(), disabled = false, textValue, class: className, children: content, onSelect, closeOnSelect = true, ...rest }: DropdownMenuCheckboxItemProps = $props()
  // As in React, preventDefault in onSelect keeps the menu open; the item is still checked. The primitive would skip
  // the check too, so it hears the select only after onSelect has run on its own event.
  let keepOpen = $state(false)
  function select() {
    const own = new CustomEvent("menuitemselect", { bubbles: true, cancelable: true })
    onSelect?.(own)
    keepOpen = own.defaultPrevented
    queueMicrotask(() => (keepOpen = false))
  }
</script>

<MenuPrimitive.CheckboxItem
  data-slot="dropdown-menu-checkbox-item"
  {...rest}
  bind:checked={() => checked ?? false, (next) => (checked = next)}
  bind:indeterminate={() => indeterminate ?? false, (next) => (indeterminate = next)}
  onSelect={select}
  closeOnSelect={closeOnSelect && !keepOpen}
  {disabled}
  {textValue}
  data-text-value={textValue}
  class={cn(dropdownMenuItemClassName, dropdownMenuInsetClassName, className)}
>
  {#snippet child({ props, checked: on, indeterminate: mixed })}
    <!-- React names a mixed item's state indeterminate; the primitive calls it unchecked. -->
    <div {...props} data-state={mixed ? "indeterminate" : on ? "checked" : "unchecked"}>
      <span class={dropdownMenuIndicatorClassName}>{#if on || mixed}<IconCheck size={16} />{/if}</span>
      {@render content?.()}
    </div>
  {/snippet}
</MenuPrimitive.CheckboxItem>
