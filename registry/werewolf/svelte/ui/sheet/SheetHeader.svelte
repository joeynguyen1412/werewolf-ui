<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { dialogHeaderClassName } from "@/registry/werewolf/svelte/ui/dialog"
  import type { SheetPartProps } from "."

  let { class: className, children, ...rest }: SheetPartProps = $props()
</script>

<div {...rest} data-slot="sheet-header" class={cn("shrink-0", dialogHeaderClassName, className)}>{@render children?.()}</div>
