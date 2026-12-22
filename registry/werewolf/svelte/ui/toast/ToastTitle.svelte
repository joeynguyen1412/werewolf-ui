<script lang="ts">
  import type { Snippet } from "svelte"
  import type { ClassValue, HTMLAttributes } from "svelte/elements"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { toastTitleClassName } from "."

  let { class: className, children, ...rest }: Omit<HTMLAttributes<HTMLDivElement>, "class" | "children"> & { class?: ClassValue; children?: Snippet } = $props()
</script>

<div {...rest} data-slot="toast-title" class={cn(toastTitleClassName, className)}>{@render children?.()}</div>
