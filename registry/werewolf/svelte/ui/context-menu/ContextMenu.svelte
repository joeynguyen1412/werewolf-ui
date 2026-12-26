<script lang="ts">
  import { onMount, setContext } from "svelte"

  import { labelledName, type AgentMenuOwner } from "@/registry/werewolf/svelte/lib/agent-control"
  import { DropdownMenu } from "@/registry/werewolf/svelte/ui/dropdown-menu"
  import Anchor from "./anchor.svelte"
  import { contextMenuKey, type ContextMenuContext, type ContextMenuProps } from "."

  let { modal = true, longPressDelay = 500, onOpenChange, children }: ContextMenuProps = $props()
  let open = $state(false)
  let position = $state({ x: 0, y: 0 })
  let trigger = $state<HTMLElement>()
  let opened = $state(0)

  function setOpen(next: boolean) {
    open = next
    onOpenChange?.(next)
  }

  setContext<ContextMenuContext>(contextMenuKey, {
    get open() {
      return open
    },
    openAt: (x, y) => {
      position = { x, y }
      opened++
      setOpen(true)
    },
    get opened() {
      return opened
    },
    get longPressDelay() {
      return longPressDelay
    },
    get trigger() {
      return trigger
    },
    set trigger(element) {
      trigger = element
    },
  })

  // For an agent the menu stands for ContextMenuTrigger, named by its aria-label, and opens by a right click on it, so
  // the trigger's own handlers decide as they do for a person.
  const agentOwner: AgentMenuOwner = {
    kind: "contextmenu",
    name: () => (trigger ? labelledName(trigger) : "") || "context menu",
    trigger: () => trigger ?? null,
    open: () => {
      const element = trigger
      if (!element) return
      const rect = element.getBoundingClientRect()
      element.dispatchEvent(
        new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 }),
      )
    },
  }

  const anchorStyle = $derived(`position: fixed; left: ${position.x}px; top: ${position.y}px; width: 1px; height: 1px; opacity: 0; pointer-events: none`)

  // The primitive gives its trigger type="button"; this one is a span. The point the menu opens from lives in document.body, not beside the trigger, so the trigger can be any element,
  // a table row included: a span next to a <tr> is invalid inside <tbody>. It mounts in the browser only, so the server
  // and the first client render agree, and nothing can open the menu before then anyway.
  let client = $state(false)
  onMount(() => (client = true))
</script>

<DropdownMenu {open} {modal} onOpenChange={setOpen}>
  {#if client}<Anchor owner={agentOwner} style={anchorStyle} />{/if}
  {@render children?.()}
</DropdownMenu>
