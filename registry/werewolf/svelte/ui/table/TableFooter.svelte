<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { tableFooterClassName, type TablePartProps } from "."

  let { class: className, children, ...rest }: TablePartProps = $props()
</script>

<tfoot data-slot="table-footer" {...rest} class={cn(tableFooterClassName, className)}>{@render children?.()}</tfoot>
