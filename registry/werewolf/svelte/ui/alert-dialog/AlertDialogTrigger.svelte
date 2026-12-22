<script lang="ts">
  import { AlertDialog as AlertDialogPrimitive } from "bits-ui"

  import type { AlertDialogTriggerProps } from "."

  // child puts the trigger's behavior on your own Button: spread the props it gets.
  let { child, children, ...rest }: AlertDialogTriggerProps = $props()
</script>

<AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...rest} {child} {children} />
