<script lang="ts">
  import { onMount, setContext } from "svelte"
  import { Portal } from "bits-ui"

  import { omitProps } from "@/registry/werewolf/svelte/lib/props"
  import { DropdownMenu, DropdownMenuTrigger } from "@/registry/werewolf/svelte/ui/dropdown-menu"
  import { contextMenuKey, type ContextMenuContext, type ContextMenuProps } from "."

  let { modal = true, longPressDelay = 500, onOpenChange, children }: ContextMenuProps = $props()
  let open = $state(false)
  let position = $state({ x: 0, y: 0 })
  let trigger = $state<HTMLElement>()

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
      setOpen(true)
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

  const anchorStyle = $derived(`position: fixed; left: ${position.x}px; top: ${position.y}px; width: 1px; height: 1px; opacity: 0; pointer-events: none`)

  // The primitive gives its trigger type="button"; this one is a span. The point the menu opens from lives in document.body, not beside the trigger, so the trigger can be any element,
  // a table row included: a span next to a <tr> is invalid inside <tbody>. It mounts in the browser only, so the server
  // and the first client render agree, and nothing can open the menu before then anyway.
  let client = $state(false)
  onMount(() => (client = true))
</script>

<DropdownMenu {open} {modal} onOpenChange={setOpen}>
  {#if client}
    <Portal>
      <DropdownMenuTrigger data-slot="context-menu-anchor" tabindex={-1} aria-hidden="true">
        {#snippet child({ props })}<span {...omitProps(props, ["type"])} aria-hidden="true" style={anchorStyle}></span>{/snippet}
      </DropdownMenuTrigger>
    </Portal>
  {/if}
  {@render children?.()}
</DropdownMenu>
