<script lang="ts">
  import type { Snippet } from "svelte"
  import type { ClassValue, HTMLAttributes } from "svelte/elements"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { toastDescriptionClassName } from "."

  let { class: className, children, ...rest }: Omit<HTMLAttributes<HTMLDivElement>, "class" | "children"> & { class?: ClassValue; children?: Snippet } = $props()
</script>

<div data-slot="toast-description" {...rest} class={cn(toastDescriptionClassName, className)}>{@render children?.()}</div>
