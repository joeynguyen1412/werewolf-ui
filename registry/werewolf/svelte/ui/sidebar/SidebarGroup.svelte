<script lang="ts">
  import { getContext, setContext } from "svelte"
  import type { HTMLButtonAttributes } from "svelte/elements"
  import IconChevronDown from "@tabler/icons-svelte-runes/icons/chevron-down"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { usePresence } from "@/registry/werewolf/svelte/lib/presence.svelte"
  import { mergeProps } from "@/registry/werewolf/svelte/lib/props"
  import { Tooltip } from "@/registry/werewolf/svelte/ui/tooltip"
  import SidebarGroupFlyout from "./SidebarGroupFlyout.svelte"
  import { useDesktop, useSidebar } from "./state.svelte"
  import {
    sidebarCompactHiddenClassName,
    sidebarCompactItemClassName,
    sidebarCompactScreenReaderClassName,
    sidebarGroupTriggerClassName,
    sidebarItemClassName,
    sidebarListKey,
    type SidebarGroupProps,
  } from "."

  // Items under one heading that opens and closes in place, drawn as a one-item accordion. On the rail of a panel
  // sidebar it opens as a flyout beside the rail instead; on any other rail, pressing it opens the sidebar.
  let { label, leadingIcon, open = $bindable(), defaultOpen = false, onOpenChange, disabled = false, class: className, children, ...rest }: SidebarGroupProps = $props()
  const sidebar = useSidebar()
  const desktop = useDesktop()
  const inList = getContext<boolean | undefined>(sidebarListKey) === true
  setContext(sidebarListKey, true)
  // svelte-ignore state_referenced_locally
  let localOpen = $state(defaultOpen)
  const isOpen = $derived(open ?? localOpen)
  // On the rail the items stay closed, whatever the group's own state.
  const shown = $derived(!sidebar.rail && isOpen)
  const dataState = $derived(shown ? "open" : "closed")
  const hide = $derived(sidebar.rail || !isOpen)
  const tooltipSide = $derived(sidebar.side === "left" ? "right" : "left")
  const flyout = $derived(sidebar.rail && sidebar.variant === "panel" && desktop.current)
  const uid = $props.id()
  const triggerId = `${uid}-trigger`
  const contentId = `${uid}-content`
  const presence = usePresence(() => shown)

  function toggle() {
    if (disabled) return
    if (sidebar.rail) {
      if (desktop.current) sidebar.setCollapsed(false)
      else sidebar.setMobileOpen(true)
    }
    const next = !shown
    localOpen = next
    open = next
    onOpenChange?.(next)
  }

  const triggerClass = $derived(
    cn(sidebarItemClassName, sidebarGroupTriggerClassName, sidebarCompactItemClassName, "max-md:in-data-compact:w-element-md", sidebar.rail && "w-element-md justify-center px-0"),
  )
  const triggerProps = $derived({
    type: "button" as const,
    "aria-controls": shown ? contentId : undefined,
    "aria-expanded": shown,
    "data-state": dataState,
    "data-disabled": disabled ? "" : undefined,
    disabled: disabled || undefined,
    "data-orientation": "vertical",
    id: triggerId,
    "data-slot": "sidebar-group-trigger",
    "aria-label": label,
    class: triggerClass,
    style: sidebar.rail ? undefined : `padding-inline: var(--sidebar-item-pad)`,
    onclick: toggle,
  })
</script>

{#snippet trigger(extra: Record<string, unknown>)}
  <button {...(mergeProps(extra, triggerProps) as HTMLButtonAttributes)}>
    {@render leadingIcon()}
    <span class={sidebar.rail ? "sr-only" : cn("min-w-0 flex-1 truncate", sidebarCompactScreenReaderClassName)}>{label}</span>
    {#if !sidebar.rail}
      <IconChevronDown
        size={16}
        aria-hidden="true"
        class={cn("transition-none motion-safe:transition-transform duration-medium ease-standard group-data-[state=open]:rotate-180", sidebarCompactHiddenClassName)}
      />
    {/if}
  </button>
{/snippet}

{#snippet group()}
  {#if flyout}
    <SidebarGroupFlyout {label} {leadingIcon} {disabled} class={className} {...rest}>{@render children?.()}</SidebarGroupFlyout>
  {:else}
    <div {...rest} data-orientation="vertical" data-slot="sidebar-group" class={className}>
      <div data-state={dataState} data-disabled={disabled ? "" : undefined} data-orientation="vertical">
        <h3 data-orientation="vertical" data-state={dataState} data-disabled={disabled ? "" : undefined}>
          {#if sidebar.rail}
            <Tooltip content={label} side={tooltipSide}>
              {#snippet child({ props })}{@render trigger(props)}{/snippet}
            </Tooltip>
          {:else}
            {@render trigger({})}
          {/if}
        </h3>
        <!-- A closed group keeps its region, hidden and empty, once its closing animation ends. -->
        <div
          {@attach presence.attach}
          data-state={dataState}
          data-disabled={disabled ? "" : undefined}
          id={contentId}
          hidden={presence.present ? undefined : true}
          role="region"
          aria-labelledby={triggerId}
          data-orientation="vertical"
          data-slot="sidebar-group-content"
          inert={hide || undefined}
          aria-hidden={hide || undefined}
          class={cn(
            "overflow-hidden [interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:h-0 data-[state=closed]:animate-exit-collapse",
            sidebarCompactHiddenClassName,
          )}
        >
          {#if presence.present}
            <!-- Nested labels line up with the trigger label: ms-md + ps-lg equals the 20px icon plus gap-sm, and both rows
                 use the same inline padding. The rail sits on that icon's center (the padding plus half of size-icon-lg,
                 from the list's ms-md). The end padding keeps each focus ring inside the clipping content. -->
            <ul
              class="relative ms-md flex flex-col gap-xs py-xs ps-lg pe-sm before:absolute before:inset-y-0 before:border-s before:border-border before:left-(--sidebar-rail)"
              style="--sidebar-rail: calc(var(--sidebar-item-pad) + var(--size-icon-lg) / 2 - var(--spacing-md))"
            >
              {@render children?.()}
            </ul>
          {/if}
        </div>
      </div>
    </div>
  {/if}
{/snippet}

{#if inList}<li>{@render group()}</li>{:else}{@render group()}{/if}
