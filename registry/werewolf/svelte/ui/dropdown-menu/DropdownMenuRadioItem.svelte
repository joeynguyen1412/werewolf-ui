<script lang="ts">
  import { DropdownMenu as MenuPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { dropdownMenuIndicatorClassName, dropdownMenuInsetClassName, dropdownMenuItemClassName, dropdownMenuRadioDotClassName, type DropdownMenuRadioItemProps } from "."

  let { value, disabled = false, textValue, class: className, children: content, onSelect, closeOnSelect = true, ...rest }: DropdownMenuRadioItemProps = $props()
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

<MenuPrimitive.RadioItem data-slot="dropdown-menu-radio-item" {...rest} onSelect={select} closeOnSelect={closeOnSelect && !keepOpen} {value} {disabled} {textValue} data-text-value={textValue} class={cn(dropdownMenuItemClassName, dropdownMenuInsetClassName, className)}>
  {#snippet children({ checked })}
    <span class={dropdownMenuIndicatorClassName}>{#if checked}<span class={dropdownMenuRadioDotClassName}></span>{/if}</span>
    {@render content?.()}
  {/snippet}
</MenuPrimitive.RadioItem>
