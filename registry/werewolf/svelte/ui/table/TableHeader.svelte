<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { tableHeaderClassName, type TablePartProps } from "."

  let { class: className, children, ...rest }: TablePartProps = $props()
</script>

<thead {...rest} data-slot="table-header" class={cn(tableHeaderClassName, className)}>{@render children?.()}</thead>
