<script lang="ts">
  import { DropdownMenu as MenuPrimitive } from "bits-ui"
  import IconChevronRight from "@tabler/icons-svelte-runes/icons/chevron-right"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { dropdownMenuInsetClassName, dropdownMenuItemClassName, dropdownMenuSubTriggerClassName, type DropdownMenuSubTriggerProps } from "."

  let { disabled = false, textValue, inset = false, leadingIcon, class: className, children, ...rest }: DropdownMenuSubTriggerProps = $props()
</script>

<MenuPrimitive.SubTrigger
  {...rest}
  data-slot="dropdown-menu-sub-trigger"
  {disabled}
  {textValue}
  data-text-value={textValue}
  class={cn(dropdownMenuItemClassName, dropdownMenuSubTriggerClassName, inset && dropdownMenuInsetClassName, className)}
>
  {@render leadingIcon?.()}
  {@render children?.()}
  <IconChevronRight data-slot="dropdown-menu-sub-icon" size={16} class="ms-auto rtl:rotate-180" aria-hidden="true" />
</MenuPrimitive.SubTrigger>
