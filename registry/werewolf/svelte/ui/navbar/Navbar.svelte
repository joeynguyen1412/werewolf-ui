<script lang="ts">
  import { onMount, setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { navbarContentWidth, navbarKey, navbarRootClassName, navbarRowIsNarrow, navbarStickyClassName, type NavbarContext, type NavbarProps } from "."

  let { label, menuLabel = "Menu", sticky = false, class: className, children, ...rest }: NavbarProps = $props()

  // A bar narrower than the row needs folds its links into the sheet, measured from its own width.
  let nav = $state<HTMLElement>()
  let rowCollapsed = $state(false)
  setContext<NavbarContext>(navbarKey, {
    inMenu: false,
    close: () => {},
    get menuLabel() {
      return menuLabel
    },
    get rowCollapsed() {
      return rowCollapsed
    },
  })

  onMount(() => {
    const element = nav
    if (!element) return
    const apply = (width: number) => (rowCollapsed = navbarRowIsNarrow(width))
    apply(navbarContentWidth(element))
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width
      if (width !== undefined) apply(width)
    })
    observer.observe(element)
    return () => observer.disconnect()
  })
</script>

<nav bind:this={nav} data-slot="navbar" {...rest} aria-label={label} data-sticky={sticky || undefined} class={cn(navbarRootClassName, sticky && navbarStickyClassName, className)}>
  {@render children?.()}
</nav>
