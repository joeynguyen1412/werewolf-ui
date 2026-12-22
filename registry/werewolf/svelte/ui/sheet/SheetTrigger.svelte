<script lang="ts">
  import { Dialog as DialogPrimitive } from "bits-ui"

  import type { SheetTriggerProps } from "."

  // child puts the trigger behavior on your own Button: spread the props it gets.
  let { child, children, ...rest }: SheetTriggerProps = $props()
</script>

<DialogPrimitive.Trigger data-slot="sheet-trigger" {...rest} {child} {children} />
