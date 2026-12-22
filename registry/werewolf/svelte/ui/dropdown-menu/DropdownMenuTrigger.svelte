<script lang="ts">
  import { DropdownMenu as MenuPrimitive } from "bits-ui"

  import type { DropdownMenuTriggerProps } from "."

  // Opens on press, so the menu is already there when the button is released, on Enter or Space, and on ArrowDown.
  let { disabled, child, children, ...rest }: DropdownMenuTriggerProps = $props()
</script>

<MenuPrimitive.Trigger {...rest} data-slot="dropdown-menu-trigger" {disabled} data-disabled={disabled ? "" : undefined} {child} {children} />
