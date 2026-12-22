<script lang="ts">
  import { getContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { mergeProps, omitProps } from "@/registry/werewolf/svelte/lib/props"
  import { Badge } from "@/registry/werewolf/svelte/ui/badge"
  import { Tooltip } from "@/registry/werewolf/svelte/ui/tooltip"
  import { useSidebar } from "./state.svelte"
  import {
    crossFadeIconsClassName,
    sidebarCompactItemClassName,
    sidebarCompactItemIconClassName,
    sidebarCompactScreenReaderClassName,
    sidebarItemActiveClassName,
    sidebarItemClassName,
    sidebarItemRailClassName,
    sidebarItemRailIconClassName,
    sidebarListKey,
    type SidebarItemProps,
  } from "."

  // One destination. A link when href is set, a button otherwise, and child puts it on your own element (a router
  // link). On the icon rail only the icon shows, in a Tooltip that names it.
  let {
    active: activeProp,
    value,
    href,
    count,
    leadingIcon,
    leadingIconOn,
    disabled = false,
    class: className,
    style,
    children,
    child,
    onclick,
    onclickcapture,
    tabindex,
    ...rest
  }: SidebarItemProps = $props()
  const sidebar = useSidebar()
  const inList = getContext<boolean | undefined>(sidebarListKey) === true
  const active = $derived(activeProp ?? (value !== undefined && value === sidebar.selectedValue))
  const tooltipSide = $derived(sidebar.side === "left" ? "right" : "left")
  const hasIcon = $derived(Boolean(leadingIcon))
  const countText = $derived(count !== undefined ? ` (${count})` : "")

  function blockActivation(event: MouseEvent) {
    event.preventDefault()
    event.stopPropagation()
  }

  // Picking a destination in the small-screen Sheet closes it. A router link prevents the default to navigate on the
  // client, so this does not check defaultPrevented.
  function activate(event: MouseEvent & { currentTarget: EventTarget & HTMLAnchorElement }) {
    onclick?.(event)
    if (value !== undefined) sidebar.setSelectedValue(value)
    sidebar.closeFlyout?.()
    if (sidebar.mobileOpen) sidebar.setMobileOpen(false)
  }

  const own = $derived({
    ...rest,
    "data-slot": "sidebar-item",
    "data-active": active || undefined,
    "data-value": value,
    "aria-current": active ? ("page" as const) : undefined,
    class: cn(
      sidebarItemClassName,
      !sidebar.rail && "w-full text-start",
      active && sidebarItemActiveClassName,
      sidebar.rail && sidebarItemRailClassName,
      sidebar.rail && hasIcon && sidebarItemRailIconClassName,
      sidebarCompactItemClassName,
      hasIcon && sidebarCompactItemIconClassName,
      disabled && "pointer-events-none text-text-disabled [&_svg]:text-icon-disabled",
      className,
    ),
    style: [sidebar.rail ? "" : `padding-inline: var(--sidebar-item-pad)`, style].filter(Boolean).join("; ") || undefined,
    "aria-disabled": disabled || undefined,
    tabindex: disabled ? -1 : tabindex,
    onclick: disabled ? blockActivation : activate,
    onclickcapture: disabled ? blockActivation : onclickcapture,
  })
</script>

{#snippet icon()}
  {#if leadingIcon && leadingIconOn}
    <!-- Both stay mounted in one cell and cross-fade, so the outline leaves as the fill arrives. -->
    <span data-slot="sidebar-item-icons" aria-hidden="true" class={crossFadeIconsClassName}>
      <span class={cn("inline-flex", active && "opacity-0")}>{@render leadingIcon()}</span>
      <span class={cn("inline-flex", !active && "opacity-0")}>{@render leadingIconOn()}</span>
    </span>
  {:else if active && leadingIconOn}
    {@render leadingIconOn()}
  {:else}
    {@render leadingIcon?.()}
  {/if}
{/snippet}

{#snippet content()}
  {@render icon()}
  {#if sidebar.rail && hasIcon}
    <span class="sr-only">{@render children?.()}{countText}</span>
  {:else}
    <span data-slot="sidebar-item-label" class={cn("truncate", hasIcon && sidebarCompactScreenReaderClassName)}>{@render children?.()}</span>
    {#if count !== undefined}
      <Badge data-slot="sidebar-item-count" class={cn("ms-auto", hasIcon && sidebarCompactScreenReaderClassName)}>{count}</Badge>
    {/if}
  {/if}
{/snippet}

{#snippet item(extra: Record<string, unknown>)}
  {#if child}
    {@render child({ props: mergeProps(omitProps(extra, ["type"]), own), content })}
  {:else if href !== undefined}
    <!-- The Tooltip's trigger props name a button type, which a link does not take. -->
    <a {...mergeProps(omitProps(extra, ["type"]), own)} href={disabled ? undefined : href}>{@render content()}</a>
  {:else}
    <!-- A button item never submits a form by accident. -->
    <button {...mergeProps(extra, own)} type="button" disabled={disabled || undefined}>{@render content()}</button>
  {/if}
{/snippet}

{#snippet tooltipLabel()}{@render children?.()}{countText}{/snippet}

{#snippet entry()}
  {#if !sidebar.rail}
    {@render item({})}
  {:else}
    <Tooltip content={tooltipLabel} side={tooltipSide}>
      {#snippet child({ props })}
        {#if disabled}
          <!-- A disabled item takes no pointer events and leaves the tab order, so a wrapper hosts the Tooltip trigger:
               hovering it still shows the name on the rail. -->
          <span {...props} data-slot="sidebar-item-tooltip-host" class="flex w-fit">{@render item({})}</span>
        {:else}
          {@render item(props)}
        {/if}
      {/snippet}
    </Tooltip>
  {/if}
{/snippet}

{#if inList}<li>{@render entry()}</li>{:else}{@render entry()}{/if}
