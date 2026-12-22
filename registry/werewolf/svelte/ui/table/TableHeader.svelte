<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { tableHeaderClassName, type TablePartProps } from "."

  let { class: className, children, ...rest }: TablePartProps = $props()
</script>

<thead data-slot="table-header" {...rest} class={cn(tableHeaderClassName, className)}>{@render children?.()}</thead>
