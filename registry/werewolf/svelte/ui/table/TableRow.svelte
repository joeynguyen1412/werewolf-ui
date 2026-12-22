<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { tableRowClassName, type TableRowProps } from "."

  let { selected = false, class: className, children, ...rest }: TableRowProps = $props()
</script>

<tr {...rest} data-slot="table-row" data-selected={selected ? "" : undefined} class={cn(tableRowClassName, className)}>{@render children?.()}</tr>
