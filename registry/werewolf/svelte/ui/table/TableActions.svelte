<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { tableActionsClassName, type TablePartProps } from "."

  let { class: className, children, ...rest }: TablePartProps = $props()
</script>

<div data-slot="table-actions" {...rest} class={cn(tableActionsClassName, className)}>{@render children?.()}</div>
