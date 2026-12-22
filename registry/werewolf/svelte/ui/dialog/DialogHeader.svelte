<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { dialogHeaderClassName, type DialogPartProps } from "."

  let { class: className, children, ...rest }: DialogPartProps = $props()
</script>

<div data-slot="dialog-header" {...rest} class={cn(dialogHeaderClassName, className)}>{@render children?.()}</div>
