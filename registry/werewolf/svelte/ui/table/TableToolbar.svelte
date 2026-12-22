<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { tableToolbarClassName, type TablePartProps } from "."

  let { class: className, children, ...rest }: TablePartProps = $props()
</script>

<div {...rest} data-slot="table-toolbar" class={cn(tableToolbarClassName, className)}>{@render children?.()}</div>
