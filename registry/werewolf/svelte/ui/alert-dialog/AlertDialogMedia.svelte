<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { alertDialogMediaClassName, type AlertDialogPartProps } from "."

  // Decorative: the title says what is at stake, so the icon is hidden from screen readers.
  let { class: className, children, ...rest }: AlertDialogPartProps = $props()
</script>

<div {...rest} data-slot="alert-dialog-media" aria-hidden="true" class={cn(alertDialogMediaClassName, className)}>{@render children?.()}</div>
