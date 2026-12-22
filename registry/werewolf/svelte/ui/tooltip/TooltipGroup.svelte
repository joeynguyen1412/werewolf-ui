<script lang="ts">
  import { setContext } from "svelte"
  import { Tooltip as TooltipPrimitive } from "bits-ui"

  import { TOOLTIP_DELAY, tooltipGroupKey, type TooltipGroupProps } from "."

  // Tooltips that sit together, such as the buttons of a toolbar or the items of an icon rail. Once one has shown, moving
  // to the next opens it at once, with no delay and no fade. Wrap the toolbar, or the whole app.
  let { delayDuration = TOOLTIP_DELAY, skipDelayDuration = 300, children }: TooltipGroupProps = $props()
  setContext(tooltipGroupKey, true)
</script>

<TooltipPrimitive.Provider {delayDuration} {skipDelayDuration}>{@render children?.()}</TooltipPrimitive.Provider>
