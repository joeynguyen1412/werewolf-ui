<script lang="ts">
  import { getContext, onMount } from "svelte"
  import IconChevronDown from "@tabler/icons-svelte-runes/icons/chevron-down"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { usePresence } from "@/registry/werewolf/svelte/lib/presence.svelte"
  import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/svelte/ui/popover"
  import NavbarProvide from "./NavbarProvide.svelte"
  import {
    anotherSubmenuHasFocus,
    firstNavbarLink,
    isSubmenuTrigger,
    menuCoordinatorKey,
    navbarChevronClassName,
    navbarKey,
    navbarLinkClassName,
    navbarMenuLinkClassName,
    navbarMenuListClassName,
    navbarSubmenuCollapseClassName,
    type MenuCoordinator,
    type NavbarContext,
    type NavbarMenuProps,
  } from "."

  let { label, defaultOpen = false, icon, children }: NavbarMenuProps = $props()
  const id = $props.id()
  const panelId = `${id}panel`
  const navbar = getContext<NavbarContext>(navbarKey)
  const coordinator = getContext<MenuCoordinator | undefined>(menuCoordinatorKey)
  const inMenu = navbar.inMenu

  // svelte-ignore state_referenced_locally
  let localOpen = $state(defaultOpen)
  const open = $derived(coordinator ? coordinator.openId === id : localOpen)
  let trigger = $state<HTMLButtonElement | null>(null)
  let focusOnOpen = false

  // Which of the links is current: they list themselves, drawn once with nothing on the page, so the trigger can show it.
  let links = $state.raw<(() => boolean)[]>([])
  const collector: NavbarContext = {
    ...navbar,
    collect(active) {
      links = [...links, active]
      return () => (links = links.filter((link) => link !== active))
    },
  }
  const current = $derived(links.some((active) => active()))

  onMount(() => {
    if (!coordinator || !defaultOpen) return
    // A bar that starts narrow keeps its row submenus closed.
    if (!inMenu && navbar.rowCollapsed) return
    coordinator.claim(id)
  })

  function focusLink() {
    firstNavbarLink(document.getElementById(panelId))?.focus()
  }

  function setOpen(next: boolean, fromUser = false) {
    if (next) {
      if (fromUser) {
        if (open) {
          focusLink()
          return
        }
        focusOnOpen = true
      }
      if (coordinator) coordinator.claim(id)
      else localOpen = true
      return
    }
    focusOnOpen = false
    if (coordinator) coordinator.release(id)
    else localOpen = false
  }

  // The panel mounts when the submenu opens; a submenu the user opened puts focus on its first link.
  const panel = (element: HTMLElement) => {
    if (!focusOnOpen) return
    // A panel in a portal can mount before it is on the page; it takes focus once it is.
    const attempt = (tries: number) => {
      if (!focusOnOpen) return
      const link = firstNavbarLink(element)
      if (link && element.isConnected) {
        focusOnOpen = false
        link.focus()
        return
      }
      if (tries < 10) requestAnimationFrame(() => attempt(tries + 1))
    }
    attempt(0)
  }

  const linkContext: NavbarContext = {
    inMenu: true,
    get menuLabel() {
      return navbar.menuLabel
    },
    get rowCollapsed() {
      return navbar.rowCollapsed
    },
    close: () => {
      if (coordinator) coordinator.release(id)
      else localOpen = false
      navbar.close()
    },
  }

  function onTriggerKeydown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      setOpen(true, true)
      return
    }
    if (event.key === "Escape" && inMenu && open) {
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
    }
  }

  function onPanelKeydown(event: KeyboardEvent) {
    if (event.key !== "Escape" || !inMenu) return
    event.preventDefault()
    event.stopPropagation()
    setOpen(false)
    trigger?.focus()
  }

  // In the sheet a closing submenu stays on screen for its exit, but its links leave the tab order and the
  // accessibility tree at once.
  const presence = usePresence(() => inMenu && open)

  function onFocusOutside(event: Event) {
    if (isSubmenuTrigger(event.target)) event.preventDefault()
  }
  function onCloseAutoFocus(event: Event) {
    if (anotherSubmenuHasFocus(trigger, panelId)) event.preventDefault()
  }
</script>

<NavbarProvide navbar={collector}>{@render children?.()}</NavbarProvide>

{#snippet submenu()}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <ul id={panelId} data-slot="navbar-submenu" class={cn(navbarMenuListClassName, inMenu && "ps-lg")} onkeydown={onPanelKeydown} {@attach panel}>
    <NavbarProvide navbar={linkContext}>{@render children?.()}</NavbarProvide>
  </ul>
{/snippet}

{#if inMenu}
  <li class="flex flex-col">
    <button
      bind:this={trigger}
      type="button"
      data-slot="navbar-submenu-trigger"
      aria-expanded={open}
      aria-controls={panelId}
      data-current={current || undefined}
      class={cn(navbarLinkClassName, navbarMenuLinkClassName)}
      onkeydown={onTriggerKeydown}
      onclick={() => setOpen(!open, !open)}
    >
      {@render icon?.()}{label}<IconChevronDown size={16} aria-hidden="true" class={cn(navbarChevronClassName, open && "rotate-180", "ms-auto")} />
    </button>
    {#if presence.present}
      <div data-slot="navbar-submenu-collapse" data-state={open ? "open" : "closed"} inert={!open || undefined} class={navbarSubmenuCollapseClassName} {@attach presence.attach}>
        {@render submenu()}
      </div>
    {/if}
  </li>
{:else}
  <li class="flex shrink-0">
    <Popover {open} onOpenChange={(next) => setOpen(next, next)}>
      <PopoverTrigger>
        {#snippet child({ props })}
          <button
            {...props}
            bind:this={trigger}
            type="button"
            data-slot="navbar-submenu-trigger"
            aria-expanded={open}
            aria-controls={panelId}
            data-current={current || undefined}
            class={navbarLinkClassName}
            onkeydown={(event) => {
              ;(props.onkeydown as ((event: KeyboardEvent) => void) | undefined)?.(event)
              onTriggerKeydown(event)
            }}
          >
            {@render icon?.()}{label}<IconChevronDown size={16} aria-hidden="true" class={cn(navbarChevronClassName, open && "rotate-180")} />
          </button>
        {/snippet}
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={label} class="w-auto min-w-48 p-xs" onOpenAutoFocus={(event) => event.preventDefault()} {onFocusOutside} {onCloseAutoFocus}>
        {@render submenu()}
      </PopoverContent>
    </Popover>
  </li>
{/if}
