<script lang="ts">
  import { getContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { pressElement, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { collapsibleKey, collapsibleTriggerClassName, type CollapsibleContext, type CollapsibleTriggerProps } from "."

  let { disabled, class: className, children, onclick, ...rest }: CollapsibleTriggerProps = $props()
  const root = getContext<CollapsibleContext>(collapsibleKey)
  const off = $derived(disabled || root.disabled)

  let trigger = $state<HTMLButtonElement | null>(null)
  const pressTrigger = () => {
    if (trigger) pressElement(trigger)
  }
  useAgentControl(() => ({
    kind: "collapsible",
    element: () => trigger,
    state: () => ({ open: root.open }),
    actions: {
      expand: () => {
        if (!root.open) pressTrigger()
      },
      collapse: () => {
        if (root.open) pressTrigger()
      },
      toggle: pressTrigger,
    },
  }))

  function press(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onclick?.(event)
    if (!event.defaultPrevented) root.toggle()
  }
</script>

<button
  {...rest}
  bind:this={trigger}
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
