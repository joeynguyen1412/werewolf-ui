<script lang="ts">
  import { DropdownMenu as MenuPrimitive } from "bits-ui"

  import type { DropdownMenuSubProps } from "."

  let { open = $bindable(false), children, ...rest }: DropdownMenuSubProps = $props()
</script>

<MenuPrimitive.Sub {...rest} bind:open>{@render children?.()}</MenuPrimitive.Sub>
