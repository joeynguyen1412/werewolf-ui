<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { tableBodyClassName, type TablePartProps } from "."

  let { class: className, children, ...rest }: TablePartProps = $props()
</script>

<tbody data-slot="table-body" {...rest} class={cn(tableBodyClassName, className)}>{@render children?.()}</tbody>
