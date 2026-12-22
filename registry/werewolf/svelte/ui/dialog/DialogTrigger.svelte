<script lang="ts">
  import { Dialog as DialogPrimitive } from "bits-ui"

  import type { DialogTriggerProps } from "."

  // child puts the trigger's behavior on your own Button: spread the props it gets.
  let { child, children, ...rest }: DialogTriggerProps = $props()
</script>

<DialogPrimitive.Trigger data-slot="dialog-trigger" {...rest} {child} {children} />
