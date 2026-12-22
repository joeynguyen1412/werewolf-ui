<script lang="ts">
  import { getContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { toolbarOrientationKey, toolbarSeparatorClassName, type ToolbarOrientation, type ToolbarPartProps } from "."

  // A line between groups of controls. It runs across the toolbar: vertical in a row, horizontal in a column.
  let { class: className, children: _children, ...rest }: ToolbarPartProps = $props()
  const orientation = getContext<(() => ToolbarOrientation) | undefined>(toolbarOrientationKey)
</script>

<div
  data-slot="toolbar-separator"
  {...rest}
  role="separator"
  aria-orientation={(orientation?.() ?? "horizontal") === "horizontal" ? "vertical" : "horizontal"}
  class={cn(toolbarSeparatorClassName, className)}
></div>
