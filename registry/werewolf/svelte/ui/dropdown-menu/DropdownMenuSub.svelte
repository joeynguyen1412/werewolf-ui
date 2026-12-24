<script lang="ts">
  import { DropdownMenu as MenuPrimitive } from "bits-ui"

  import type { DropdownMenuSubProps } from "."

  let { open = $bindable(), children, ...rest }: DropdownMenuSubProps = $props()
</script>

<MenuPrimitive.Sub {...rest} bind:open={() => open ?? false, (next) => (open = next)}>{@render children?.()}</MenuPrimitive.Sub>
