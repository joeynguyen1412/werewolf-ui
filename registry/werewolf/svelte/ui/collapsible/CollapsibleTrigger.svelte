<script lang="ts">
  import { getContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { collapsibleKey, collapsibleTriggerClassName, type CollapsibleContext, type CollapsibleTriggerProps } from "."

  let { disabled, class: className, children, onclick, ...rest }: CollapsibleTriggerProps = $props()
  const root = getContext<CollapsibleContext>(collapsibleKey)
  const off = $derived(disabled || root.disabled)

  function press(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onclick?.(event)
    if (!event.defaultPrevented) root.toggle()
  }
</script>

<button
  {...rest}
  type="button"
  data-slot="collapsible-trigger"
  data-state={root.open ? "open" : "closed"}
  aria-expanded={root.open}
  aria-controls={root.contentId}
  disabled={off || undefined}
  data-disabled={off ? "" : undefined}
  class={cn(collapsibleTriggerClassName, className)}
  onclick={press}
>
  {@render children?.()}
</button>
