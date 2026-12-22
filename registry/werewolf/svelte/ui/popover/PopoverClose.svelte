<script lang="ts">
  import { Popover as PopoverPrimitive } from "bits-ui"

  import type { PopoverCloseProps } from "."

  // A Done or Cancel button inside the panel; focus goes back to the trigger. child puts it on your own Button.
  let { child, children, ...rest }: PopoverCloseProps = $props()
</script>

<PopoverPrimitive.Close {...rest} data-slot="popover-close" {child} {children} />
