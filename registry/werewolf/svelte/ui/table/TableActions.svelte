<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { tableActionsClassName, type TablePartProps } from "."

  let { class: className, children, ...rest }: TablePartProps = $props()
</script>

<div {...rest} data-slot="table-actions" class={cn(tableActionsClassName, className)}>{@render children?.()}</div>
