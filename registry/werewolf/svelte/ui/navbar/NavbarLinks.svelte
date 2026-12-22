<script lang="ts">
  import { getContext, setContext } from "svelte"
  import IconMenu2 from "@tabler/icons-svelte-runes/icons/menu-2"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { Button } from "@/registry/werewolf/svelte/ui/button"
  import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/registry/werewolf/svelte/ui/sheet"
  import NavbarIndicatorList from "./NavbarIndicatorList.svelte"
  import NavbarProvide from "./NavbarProvide.svelte"
  import { menuCoordinatorKey, navbarKey, navbarListClassName, navbarMenuListClassName, submenuHandlesEscape, type MenuCoordinator, type NavbarClassProps, type NavbarContext } from "."

  // Attributes go to the row's list, as React spreads them there.
  let { class: className, children, ...rest }: NavbarClassProps = $props()
  const navbar = getContext<NavbarContext>(navbarKey)
  let open = $state(false)

  // One submenu open at a time, in the row and in the sheet each.
  let rowOpen = $state<string | null>(null)
  let sheetOpen = $state<string | null>(null)
  const coordinator = (get: () => string | null, set: (id: string | null) => void): MenuCoordinator => ({
    get openId() {
      return get()
    },
    claim: (id) => set(id),
    release: (id) => {
      if (get() === id) set(null)
    },
  })
  setContext(
    menuCoordinatorKey,
    coordinator(
      () => rowOpen,
      (id) => (rowOpen = id),
    ),
  )
  const sheetCoordinator = coordinator(
    () => sheetOpen,
    (id) => (sheetOpen = id),
  )
  const sheetNavbar: NavbarContext = {
    inMenu: true,
    close: () => (open = false),
    get menuLabel() {
      return navbar.menuLabel
    },
    get rowCollapsed() {
      return navbar.rowCollapsed
    },
  }

  $effect(() => {
    if (navbar.rowCollapsed) rowOpen = null
  })

  function setOpen(next: boolean) {
    open = next
    if (!next) sheetOpen = null
  }

  function onEscapeKeydown(event: KeyboardEvent) {
    if (submenuHandlesEscape(event.target)) event.preventDefault()
  }
</script>

<!-- Submenus open in a Popover outside the row, so the row's fill marks the trigger whose page is current. -->
<NavbarIndicatorList data-slot="navbar-list" {...rest} selected="[data-current]" class={cn(navbarListClassName, "@max-sm:hidden", className)}>
  {@render children?.()}
</NavbarIndicatorList>
<div data-slot="navbar-menu" class="order-last flex @sm:hidden">
  <Sheet {open} onOpenChange={setOpen}>
    <SheetTrigger>
      {#snippet child({ props })}<Button {...props} variant="ghost" iconOnly aria-label={navbar.menuLabel}><IconMenu2 size={16} /></Button>{/snippet}
    </SheetTrigger>
    <SheetContent side="right" size="sm" {onEscapeKeydown}>
      <SheetHeader>
        <SheetTitle>{navbar.menuLabel}</SheetTitle>
      </SheetHeader>
      <NavbarProvide navbar={sheetNavbar} coordinator={sheetCoordinator}>
        <!-- A submenu opens in place here, so the fill goes to the current link itself once it is shown. -->
        <NavbarIndicatorList data-slot="navbar-menu-list" selected={'[data-slot="navbar-link"][data-current]'} class={navbarMenuListClassName}>
          {@render children?.()}
        </NavbarIndicatorList>
      </NavbarProvide>
    </SheetContent>
  </Sheet>
</div>
