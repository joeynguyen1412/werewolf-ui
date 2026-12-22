<script lang="ts">
  import { onDestroy, type Snippet } from "svelte"
  import type { ClassValue, HTMLAttributes, HTMLButtonAttributes } from "svelte/elements"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { mergeProps } from "@/registry/werewolf/svelte/lib/props"
  import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/svelte/ui/popover"
  import SidebarScope from "./SidebarScope.svelte"
  import { useSidebar } from "./state.svelte"
  import { SUBMENU_CLOSE_DELAY, sidebarGroupTriggerClassName, sidebarItemClassName, sidebarItemRailClassName, sidebarItemRailIconClassName } from "."

  // The group on the rail of a panel sidebar: its items open in a flyout beside the rail, on hover or on a press, which
  // also moves focus to the first item.
  let {
    label,
    leadingIcon,
    disabled,
    class: className,
    children,
    ...rest
  }: Omit<HTMLAttributes<HTMLDivElement>, "class" | "children"> & { label: string; leadingIcon: Snippet; disabled?: boolean; class?: ClassValue; children?: Snippet } = $props()
  const sidebar = useSidebar()
  let open = $state(false)
  // The flyout renders in a portal: found by its id.
  const uid = $props.id()
  const contentId = `${uid}-submenu`
  const content = () => document.getElementById(contentId)
  let closeTimer: ReturnType<typeof setTimeout> | undefined
  // Focus moves into the flyout only when the keyboard or a press opened it, not a passing pointer.
  let focusOnOpen = false

  function focusFirstDestination() {
    const controls = content()?.querySelectorAll<HTMLElement>("button,a[href]") ?? []
    ;[...controls].find((control) => !control.hasAttribute("disabled") && control.getAttribute("aria-disabled") !== "true")?.focus()
  }
  const cancelClose = () => clearTimeout(closeTimer)
  onDestroy(cancelClose)
  function closeLater() {
    cancelClose()
    closeTimer = setTimeout(() => {
      if (content()?.contains(document.activeElement)) return
      open = false
    }, SUBMENU_CLOSE_DELAY)
  }
  function hoverOpen(event: PointerEvent) {
    cancelClose()
    if (disabled || event.pointerType === "touch") return
    if (!open) focusOnOpen = false
    open = true
  }
  const enableFocus = () => (focusOnOpen = true)
  function activate(event: MouseEvent) {
    event.preventDefault()
    enableFocus()
    open = true
    requestAnimationFrame(focusFirstDestination)
  }
  function onOpenAutoFocus(event: Event) {
    event.preventDefault()
    if (focusOnOpen) requestAnimationFrame(focusFirstDestination)
  }
  function onCloseAutoFocus(event: Event) {
    if (!focusOnOpen) event.preventDefault()
  }
  const side = $derived(sidebar.side === "left" ? "right" : "left")
</script>

<div {...rest} data-slot="sidebar-group" class={className}>
  <Popover bind:open>
    <PopoverTrigger>
      {#snippet child({ props })}
        <button
          {...(mergeProps(props, {
            type: "button",
            "data-slot": "sidebar-group-trigger",
            "aria-label": label,
            disabled,
            class: cn(sidebarItemClassName, sidebarGroupTriggerClassName, sidebarItemRailClassName, sidebarItemRailIconClassName),
            onpointerenter: hoverOpen,
            onpointerleave: closeLater,
            onpointerdown: enableFocus,
            onclick: activate,
            onkeydown: enableFocus,
          }) as HTMLButtonAttributes)}
        >
          {@render leadingIcon()}
          <span class="sr-only">{label}</span>
        </button>
      {/snippet}
    </PopoverTrigger>
    <PopoverContent
      id={contentId}
      data-slot="sidebar-submenu"
      aria-label={label}
      {side}
      align="start"
      class="w-56 p-sm"
      style="--sidebar-item-pad: max(var(--spacing-sm),min(var(--size-element-md)/2,var(--radius-element)))"
      onpointerenter={cancelClose}
      onpointerleave={closeLater}
      onpointerdown={enableFocus}
      onkeydown={enableFocus}
      {onOpenAutoFocus}
      {onCloseAutoFocus}
    >
      <p class="px-sm py-xs font-sans text-xs font-medium text-text-secondary" style="padding-inline: var(--sidebar-item-pad)">{label}</p>
      <SidebarScope values={() => ({ rail: false, closeFlyout: () => (open = false) })}>
        <ul class="flex flex-col gap-sm">{@render children?.()}</ul>
      </SidebarScope>
    </PopoverContent>
  </Popover>
</div>
