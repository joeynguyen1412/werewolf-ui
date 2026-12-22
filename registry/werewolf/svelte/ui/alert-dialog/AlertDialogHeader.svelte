<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { dialogHeaderClassName } from "@/registry/werewolf/svelte/ui/dialog"
  import type { AlertDialogPartProps } from "."

  let { class: className, children, ...rest }: AlertDialogPartProps = $props()
</script>

<div {...rest} data-slot="alert-dialog-header" class={cn(dialogHeaderClassName, className)}>{@render children?.()}</div>
