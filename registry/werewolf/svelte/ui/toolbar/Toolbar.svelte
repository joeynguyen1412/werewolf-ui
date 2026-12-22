<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { provideCompositeFocus, useCompositeFocus } from "@/registry/werewolf/svelte/lib/composite-focus.svelte"
  import { toolbarClassName, toolbarOrientationKey, type ToolbarProps } from "."

  /**
   * A row of Buttons, Toggles and ToggleGroups that takes one Tab stop. The arrow keys, Home and End move between its
   * controls in the order they are written; a ToggleGroup inside leaves its own arrow keys to the toolbar.
   */
  let { orientation = "horizontal", loop = true, dir, class: className, children, onfocusin, onkeydown, ...rest }: ToolbarProps = $props()
  let root = $state<HTMLDivElement | null>(null)
  const focus = useCompositeFocus(() => root, { orientation: () => orientation, loop: () => loop, dir: () => dir })
  provideCompositeFocus()
  setContext(toolbarOrientationKey, () => orientation)
</script>

<div
  data-slot="toolbar"
  {...rest}
  bind:this={root}
  role="toolbar"
  aria-orientation={orientation}
  {...dir ? { dir } : {}}
  data-orientation={orientation}
  data-composite-focus=""
  class={cn(toolbarClassName, className)}
  onfocusin={(event) => {
    onfocusin?.(event)
    focus.onFocus(event)
  }}
  onkeydown={(event) => {
    onkeydown?.(event)
    focus.onKeydown(event)
  }}
>
  {@render children?.()}
</div>
