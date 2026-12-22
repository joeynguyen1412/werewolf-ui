<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { toolbarGroupClassName, type ToolbarPartProps } from "."

  // A named cluster inside a toolbar, such as the text styles. Its controls stay in the toolbar's single Tab stop.
  let { class: className, children, ...rest }: ToolbarPartProps = $props()
</script>

<div {...rest} role="group" data-slot="toolbar-group" class={cn(toolbarGroupClassName, className)}>{@render children?.()}</div>
