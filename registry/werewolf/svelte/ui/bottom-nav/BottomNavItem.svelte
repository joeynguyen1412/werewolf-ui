<script lang="ts">
  import { getContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { Badge } from "@/registry/werewolf/svelte/ui/badge"
  import {
    bottomNavBadgeClassName,
    bottomNavDotClassName,
    bottomNavIconClassName,
    bottomNavIconsClassName,
    bottomNavItemClassName,
    bottomNavKey,
    bottomNavLabelClassName,
    type BottomNavContext,
    type BottomNavItemProps,
  } from "."

  let { href, label, icon, activeIcon, active = false, count, dot = false, class: className, "aria-label": ariaLabel, ...rest }: BottomNavItemProps = $props()
  const context = getContext<BottomNavContext | undefined>(bottomNavKey)
  if (!context) throw new Error("BottomNavItem must be used inside BottomNav")
  const nav = context

  const selected = $derived(nav.value === undefined ? active : nav.value === href)
  const shown = $derived(count !== undefined && count > 0 ? count : 0)
  const dotted = $derived(dot && shown === 0)
  const accessibleLabel = $derived(shown > 0 ? nav.countLabel(label, shown) : dotted ? nav.dotLabel(label) : undefined)
</script>

<li data-active={selected ? "true" : undefined} class="min-w-0 flex-1">
  <a
    {...rest}
    {href}
    aria-current={selected ? "page" : undefined}
    aria-label={ariaLabel ?? accessibleLabel}
    class={cn(bottomNavItemClassName, className)}
    data-slot="bottom-nav-item"
  >
    <span class={bottomNavIconClassName} data-active={selected ? "true" : undefined} aria-hidden="true">
      {#if activeIcon}
        <!-- Both icons stay mounted in one cell and cross-fade, so the outline leaves as the fill arrives instead of
             swapping in one frame (DESIGN.md 11, text and marks change in place). -->
        <span data-slot="bottom-nav-icons" class={bottomNavIconsClassName}>
          <span class={cn("inline-flex", selected && "opacity-0")}>{@render icon()}</span>
          <span class={cn("inline-flex", !selected && "opacity-0")}>{@render activeIcon()}</span>
        </span>
      {:else}
        {@render icon()}
      {/if}
      {#if shown > 0}
        <Badge aria-hidden="true" variant="destructive" class={bottomNavBadgeClassName}>{count}</Badge>
      {/if}
      {#if dotted}
        <Badge dot variant="destructive" data-slot="bottom-nav-dot" class={bottomNavDotClassName} />
      {/if}
    </span>
    <span data-slot="bottom-nav-label" class={cn(bottomNavLabelClassName, !nav.showLabels && "sr-only")}>{label}</span>
  </a>
</li>
