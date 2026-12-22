<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { dialogHeaderClassName } from "@/registry/werewolf/svelte/ui/dialog"
  import type { AlertDialogPartProps } from "."

  let { class: className, children, ...rest }: AlertDialogPartProps = $props()
</script>

<div data-slot="alert-dialog-header" {...rest} class={cn(dialogHeaderClassName, className)}>{@render children?.()}</div>
