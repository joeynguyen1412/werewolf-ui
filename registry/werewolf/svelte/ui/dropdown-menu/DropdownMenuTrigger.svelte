<script lang="ts">
  import { DropdownMenu as MenuPrimitive } from "bits-ui"

  import { menuControl, readAgentMenuOwner, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"

  import type { DropdownMenuTriggerProps } from "."

  // Opens on press, so the menu is already there when the button is released, on Enter or Space, and on ArrowDown.
  let { disabled, child, children, ...rest }: DropdownMenuTriggerProps = $props()
  let trigger = $state<HTMLElement | null>(null)
  const owner = readAgentMenuOwner()
  // The primitive names its open content in aria-controls while the menu is open.
  const isOpen = () => trigger?.getAttribute("aria-expanded") === "true"
  useAgentControl(() => {
    const control = menuControl({
      open: isOpen(),
      surface: () => {
        const id = isOpen() ? trigger?.getAttribute("aria-controls") : null
        return id ? document.getElementById(id) : null
      },
      trigger: () => trigger,
      owner,
    })
    if (owner) return control
    // The primitive opens on pointerdown and takes a click with no pointer (detail 0) as a second toggle, so a press
    // from the agent would open and close it again. ArrowDown opens it as the keyboard does.
    const open = () => {
      if (trigger && !isOpen()) trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }))
    }
    return { ...control, actions: { ...control.actions, open } }
  })
</script>

<MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...rest} bind:ref={trigger} {disabled} data-disabled={disabled ? "" : undefined} {child} {children} />
