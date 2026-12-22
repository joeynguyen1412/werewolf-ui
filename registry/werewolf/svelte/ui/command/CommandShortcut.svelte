<script lang="ts">
  import type { Snippet } from "svelte"
  import type { ClassValue, HTMLAttributes } from "svelte/elements"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { Kbd } from "@/registry/werewolf/svelte/ui/kbd"
  import { commandShortcutClassName } from "."

  let { class: className, children, ...rest }: Omit<HTMLAttributes<HTMLElement>, "class" | "children"> & { class?: ClassValue; children?: Snippet } = $props()
</script>

<Kbd data-slot="command-shortcut" size="sm" {...rest} class={cn(commandShortcutClassName, className)}>{@render children?.()}</Kbd>
