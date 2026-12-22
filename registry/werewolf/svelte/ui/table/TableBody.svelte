<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { tableBodyClassName, type TablePartProps } from "."

  let { class: className, children, ...rest }: TablePartProps = $props()
</script>

<tbody {...rest} data-slot="table-body" class={cn(tableBodyClassName, className)}>{@render children?.()}</tbody>
