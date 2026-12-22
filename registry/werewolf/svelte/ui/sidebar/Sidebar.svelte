<script lang="ts">
  import { untrack } from "svelte"
  import IconX from "@tabler/icons-svelte-runes/icons/x"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { Button } from "@/registry/werewolf/svelte/ui/button"
  import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/registry/werewolf/svelte/ui/sheet"
  import { TooltipGroup } from "@/registry/werewolf/svelte/ui/tooltip"
  import SidebarScope from "./SidebarScope.svelte"
  import { useDesktop, useSidebar } from "./state.svelte"
  import {
    sidebarClassName,
    sidebarCompactOpenChildrenClassName,
    sidebarCompactRailClassName,
    sidebarInsetClassName,
    sidebarOpenChildrenClassName,
    sidebarRailClassName,
    type SidebarProps,
  } from "."

  // The sidebar itself: the desktop column, hidden below md, plus a Sheet that opens on the same edge on small screens.
  // Both draw the same children. Other attributes go on the column.
  let { variant = "default", inset = false, sheetTitle, class: className, style, children, ...rest }: SidebarProps = $props()
  const sidebar = useSidebar()
  const desktop = useDesktop()
  // A SidebarBrand inside counts itself here, so the column knows to keep its compact rail and toggle.
  let brands = $state(0)
  function registerBrand() {
    brands += 1
    return () => {
      brands -= 1
    }
  }
  const panel = $derived(variant === "panel")
  const brand = $derived(brands > 0)
  const brandedOffcanvas = $derived(brand && sidebar.collapsible === "offcanvas" && sidebar.collapsed)
  const compact = $derived(panel || brand)
  const visibleRail = $derived(sidebar.rail || brandedOffcanvas || (compact && !desktop.current))
  const hidden = $derived(sidebar.collapsible === "offcanvas" && sidebar.collapsed && !brand)
  let aside: HTMLElement | null = $state(null)

  // When the column collapses to the rail, its contents keep the open layout until the width has finished moving, so
  // the moving edge covers the labels instead of the items jumping to the rail layout on the first frame. Opening, the
  // open layout comes back at once and the edge reveals it. Without a running width transition (reduced motion, a
  // hidden column) the rail layout comes at once; a timer covers a transition that never reports its end.
  let layoutRail = $state<boolean | null>(null)
  let previousRail: boolean | null = null
  $effect(() => {
    const rail = visibleRail
    return untrack(() => {
      const previous = previousRail
      previousRail = rail
      if (previous === null || !rail) {
        layoutRail = rail
        return
      }
      if (layoutRail) return
      const node = aside
      const computed = node ? getComputedStyle(node) : null
      const index = computed ? computed.transitionProperty.split(",").map((name) => name.trim()).indexOf("width") : -1
      const durations = computed ? computed.transitionDuration.split(",") : []
      // The duration list repeats when it is shorter than the property list.
      const duration = index >= 0 && durations.length ? parseFloat(durations[index % durations.length]) : 0
      if (!node || !(duration > 0)) {
        layoutRail = true
        return
      }
      const finish = () => {
        stop()
        layoutRail = true
      }
      const done = (event: TransitionEvent) => {
        if (event.target === node && event.propertyName === "width") finish()
      }
      const timer = window.setTimeout(finish, duration * 1000 + 100)
      node.addEventListener("transitionend", done)
      node.addEventListener("transitioncancel", done)
      function stop() {
        window.clearTimeout(timer)
        node!.removeEventListener("transitionend", done)
        node!.removeEventListener("transitioncancel", done)
      }
      return stop
    })
  })
  const shownRail = $derived(layoutRail ?? visibleRail)

  // Focus goes back to the trigger that opened the Sheet.
  function onCloseAutoFocus(event: Event) {
    event.preventDefault()
    sidebar.mobileTrigger.value?.focus()
  }
  // The inline padding of an item, set on the column and the Sheet.
  const itemPad = `--sidebar-item-pad: max(var(--spacing-sm),min(var(--size-element-md)/2,var(--radius-element)))`
</script>

<aside
  bind:this={aside}
  {...rest}
  data-slot="sidebar"
  data-collapsible={sidebar.collapsible}
  data-variant={variant}
  data-inset={inset || undefined}
  data-collapsed={sidebar.collapsed || undefined}
  data-compact={compact || undefined}
  class={cn(
    sidebarClassName,
    sidebar.side === "left" ? "border-e" : "border-s",
    inset && sidebarInsetClassName,
    compact && "flex",
    compact && sidebarCompactRailClassName,
    visibleRail && sidebarRailClassName,
    !shownRail && (compact ? sidebarCompactOpenChildrenClassName : sidebarOpenChildrenClassName),
    brandedOffcanvas && "[&_[data-slot=sidebar-content]]:hidden [&_[data-slot=sidebar-footer]]:hidden",
    hidden && "w-0 border-transparent",
    className,
  )}
  style={[style, itemPad].filter(Boolean).join("; ")}
  inert={hidden || undefined}
  aria-hidden={hidden || undefined}
>
  <!-- On the rail, once one item's name has shown, the next one shows at once. -->
  <SidebarScope values={() => ({ rail: shownRail, variant, registerBrand })}>
    <TooltipGroup>{@render children?.()}</TooltipGroup>
  </SidebarScope>
</aside>
<!-- Below md the sidebar is a Sheet from the same edge, with the same content. The title names the dialog. Without a
     SidebarBrand, whose trigger closes the Sheet, the close button gets a row of its own above the content, with
     sheetTitle beside it, so the first item never sits under it. -->
<Sheet bind:open={() => sidebar.mobileOpen, (open) => sidebar.setMobileOpen(Boolean(open))}>
  <SheetContent side={sidebar.side} size="sm" showCloseButton={false} class="w-panel-popover gap-0 p-0" style={itemPad} onCloseAutoFocus={onCloseAutoFocus}>
    <SheetTitle class="sr-only">{sheetTitle ?? "Sidebar"}</SheetTitle>
    {#if !brand}
      <div data-slot="sidebar-sheet-header" class="flex shrink-0 items-center gap-sm px-md pt-md">
        {#if sheetTitle}
          <span aria-hidden="true" data-slot="sidebar-sheet-title" class="min-w-0 flex-1 truncate px-sm font-sans text-sm font-medium text-text-primary">{sheetTitle}</span>
        {/if}
        <SheetClose>
          {#snippet child({ props })}
            <Button {...props} variant="ghost" iconOnly aria-label="Close sidebar" class="ms-auto"><IconX size={16} aria-hidden="true" /></Button>
          {/snippet}
        </SheetClose>
      </div>
    {/if}
    <SidebarScope values={() => ({ rail: false, mobileSurface: true, variant, registerBrand })}>
      {@render children?.()}
    </SidebarScope>
  </SheetContent>
</Sheet>
