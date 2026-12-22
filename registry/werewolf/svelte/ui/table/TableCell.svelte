<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { tableCellVariants, type TableCellProps } from "."

  let { align, numeric, fit, class: className, children, ...rest }: TableCellProps = $props()
</script>

<td data-slot="table-cell" {...rest} class={cn(tableCellVariants({ align, numeric, fit }), className)}>{@render children?.()}</td>
