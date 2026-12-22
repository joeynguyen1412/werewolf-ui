<script lang="ts">
  // Cancel first in the markup: left on desktop, bottom on mobile (flex-col-reverse), same as Dialog.
  import { cn } from "@/registry/werewolf/lib/utils"
  import { dialogFooterClassName } from "@/registry/werewolf/svelte/ui/dialog"
  import type { AlertDialogPartProps } from "."

  let { class: className, children, ...rest }: AlertDialogPartProps = $props()
</script>

<div data-slot="alert-dialog-footer" {...rest} class={cn(dialogFooterClassName, className)}>{@render children?.()}</div>
