<script lang="ts">
  import { Popover as PopoverPrimitive } from "bits-ui"

  import type { PopoverTriggerProps } from "."

  // child puts the trigger's behavior on your own Button: spread the props it gets.
  let { child, children, ...rest }: PopoverTriggerProps = $props()
</script>

<PopoverPrimitive.Trigger data-slot="popover-trigger" {...rest} {child} {children} />
