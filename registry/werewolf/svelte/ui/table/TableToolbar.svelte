<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { tableToolbarClassName, type TablePartProps } from "."

  let { class: className, children, ...rest }: TablePartProps = $props()
</script>

<div data-slot="table-toolbar" {...rest} class={cn(tableToolbarClassName, className)}>{@render children?.()}</div>
