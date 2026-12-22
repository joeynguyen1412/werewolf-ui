<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { sheetFooterClassName, type SheetPartProps } from "."

  let { class: className, children, ...rest }: SheetPartProps = $props()
</script>

<div data-slot="sheet-footer" {...rest} class={cn("shrink-0", sheetFooterClassName, className)}>{@render children?.()}</div>
