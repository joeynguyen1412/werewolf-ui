<script lang="ts">
  import IconLayoutSidebar from "@tabler/icons-svelte-runes/icons/layout-sidebar"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { Button } from "@/registry/werewolf/svelte/ui/button"
  import { Tooltip } from "@/registry/werewolf/svelte/ui/tooltip"
  import { useDesktop, useSidebar } from "./state.svelte"
  import { isDesktopWidth, type SidebarTriggerProps } from "."

  // Toggles the sidebar: collapse on md and up, the Sheet below it. One button, so the caller's id and other attributes
  // land on one element. On a fixed sidebar (collapsible none) it only shows below md.
  let { label = "Toggle sidebar", class: className, onclick, ...rest }: SidebarTriggerProps = $props()
  const sidebar = useSidebar()
  const desktop = useDesktop()
  const expanded = $derived(sidebar.mobileSurface ? sidebar.mobileOpen : desktop.current ? !sidebar.collapsed : sidebar.mobileOpen)

  function press(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onclick?.(event)
    if (event.defaultPrevented) return
    if (sidebar.mobileSurface) sidebar.setMobileOpen(false)
    else if (isDesktopWidth()) sidebar.setCollapsed(!sidebar.collapsed)
    else {
      sidebar.mobileTrigger.value = event.currentTarget
      sidebar.setMobileOpen(true)
    }
  }
</script>

<Tooltip content={label}>
  {#snippet child({ props })}
    <Button
      {...props}
      {...rest}
      variant="ghost"
      iconOnly
      aria-label={label}
      aria-expanded={expanded}
      class={cn(sidebar.collapsible === "none" && "md:hidden", className)}
      onclick={press}
    >
      <IconLayoutSidebar size={16} />
    </Button>
  {/snippet}
</Tooltip>
