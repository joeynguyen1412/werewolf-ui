<script lang="ts">
  import { onMount, setContext } from "svelte"

  import { DESKTOP_QUERY, sidebarKey, type SidebarContextValue, type SidebarProviderProps } from "."

  // Holds the state both the desktop sidebar and the mobile Sheet read. The toggle logic lives here so any part can
  // change it, not only the trigger.
  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    collapsed = $bindable(),
    defaultCollapsed = false,
    onCollapsedChange,
    collapsible = "icon",
    side = "left",
    children,
  }: SidebarProviderProps = $props()

  // svelte-ignore state_referenced_locally
  let ownCollapsed = $state(defaultCollapsed)
  // svelte-ignore state_referenced_locally
  let ownValue = $state(defaultValue)
  let mobileOpen = $state(false)
  const mobileTrigger = { value: null as HTMLElement | null }
  const isCollapsed = $derived(collapsed ?? ownCollapsed)
  const selectedValue = $derived(value ?? ownValue)

  onMount(() => {
    if (!window.matchMedia) return
    const desktop = window.matchMedia(DESKTOP_QUERY)
    const closeOnDesktop = () => {
      if (desktop.matches) mobileOpen = false
    }
    desktop.addEventListener("change", closeOnDesktop)
    return () => desktop.removeEventListener("change", closeOnDesktop)
  })

  setContext<SidebarContextValue>(sidebarKey, {
    get collapsed() {
      return isCollapsed
    },
    get collapsible() {
      return collapsible
    },
    get side() {
      return side
    },
    setCollapsed(next) {
      ownCollapsed = next
      collapsed = next
      onCollapsedChange?.(next)
    },
    get rail() {
      return collapsible === "icon" && isCollapsed
    },
    get mobileOpen() {
      return mobileOpen
    },
    setMobileOpen: (open) => (mobileOpen = open),
    mobileTrigger,
    mobileSurface: false,
    get selectedValue() {
      return selectedValue
    },
    setSelectedValue(next) {
      if (next === selectedValue) return
      // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
      ownValue = undefined
      value = next
      onValueChange?.(next)
    },
    variant: "default",
  })
</script>

{@render children?.()}
