<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { tableEmptyClassName, type TableEmptyProps } from "."

  // Goes in TableBody in place of the rows: "No members match your search."
  let { colspan, class: className, children, ...rest }: TableEmptyProps = $props()
</script>

<tr data-slot="table-empty">
  <td {colspan} {...rest} class={cn(tableEmptyClassName, className)}>{@render children?.()}</td>
</tr>
