<script lang="ts">
  import { AlertDialog as AlertDialogPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { omitProps } from "@/registry/werewolf/svelte/lib/props"
  import { dialogTitleClassName } from "@/registry/werewolf/svelte/ui/dialog"
  import type { AlertDialogTitleProps } from "."

  let { class: className, children, ...rest }: AlertDialogTitleProps = $props()
</script>

<!-- A real h2, as in React, so it needs no role="heading"; the open state stays on the panel. -->
<AlertDialogPrimitive.Title data-slot="alert-dialog-title" {...rest} class={cn(dialogTitleClassName, className)}>
  {#snippet child({ props })}
    <h2 {...omitProps(props, ["role", "aria-level", "data-state"])}>{@render children?.()}</h2>
  {/snippet}
</AlertDialogPrimitive.Title>
