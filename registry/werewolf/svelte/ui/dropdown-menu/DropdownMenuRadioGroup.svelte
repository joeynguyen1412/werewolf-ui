<script lang="ts">
  import { DropdownMenu as MenuPrimitive } from "bits-ui"

  import type { DropdownMenuRadioGroupProps } from "."

  // The chosen item: bind it with bind:value.
  let { value = $bindable(), children, ...rest }: DropdownMenuRadioGroupProps = $props()
</script>

<MenuPrimitive.RadioGroup data-slot="dropdown-menu-radio-group" {...rest} bind:value>{@render children?.()}</MenuPrimitive.RadioGroup>
