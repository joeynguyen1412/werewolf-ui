<script lang="ts">
  import { Dialog as DialogPrimitive } from "bits-ui"

  import type { DialogTriggerProps } from "."

  // child puts the close behavior on your own Button: spread the props it gets.
  let { child, children, ...rest }: DialogTriggerProps = $props()
</script>

<DialogPrimitive.Close {...rest} data-slot="dialog-close" {child} {children} />
