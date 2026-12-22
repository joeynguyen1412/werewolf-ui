<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { Kbd } from "@/registry/werewolf/svelte/ui/kbd"
  import type { DropdownMenuClassProps } from "."

  let { class: className, children, ...rest }: DropdownMenuClassProps = $props()
</script>

<span data-slot="dropdown-menu-shortcut" class={cn("ms-auto ps-lg", className)} {...rest}><Kbd size="sm">{@render children?.()}</Kbd></span>
