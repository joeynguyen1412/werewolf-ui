<script lang="ts">
  import type { Snippet } from "svelte"
  import type { ClassValue, HTMLAttributes } from "svelte/elements"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { toastDescriptionClassName } from "."

  let { class: className, children, ...rest }: Omit<HTMLAttributes<HTMLDivElement>, "class" | "children"> & { class?: ClassValue; children?: Snippet } = $props()
</script>

<div {...rest} data-slot="toast-description" class={cn(toastDescriptionClassName, className)}>{@render children?.()}</div>
