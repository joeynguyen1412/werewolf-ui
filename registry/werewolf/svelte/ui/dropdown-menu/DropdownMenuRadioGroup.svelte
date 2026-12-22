<script lang="ts">
  import { DropdownMenu as MenuPrimitive } from "bits-ui"

  import type { DropdownMenuRadioGroupProps } from "."

  // The chosen item: bind it with bind:value.
  let { value = $bindable(), children, ...rest }: DropdownMenuRadioGroupProps = $props()
</script>

<MenuPrimitive.RadioGroup {...rest} bind:value data-slot="dropdown-menu-radio-group">{@render children?.()}</MenuPrimitive.RadioGroup>
