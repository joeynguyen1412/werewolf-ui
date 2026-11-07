"use client"

import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { IconMenu } from "@/registry/werewolf/lib/icons"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/registry/werewolf/ui/sheet"

export type NavbarProps = React.ComponentPropsWithoutRef<"nav"> & {
  /** Names the navigation landmark: "Main". */
  label: string
  /** Name of the menu button below md, and the title of the menu it opens. Default "Menu". */
  menuLabel?: string
  /** Sticks to the top of the scrolling page on a thin glass bar. */
  sticky?: boolean
}

export type NavbarLinkProps = React.ComponentPropsWithoutRef<"a"> & {
  /** The current page: sets aria-current="page". */
  active?: boolean
  /** Renders the link behavior on its only child, such as a router link. */
  asChild?: boolean
}

export type NavbarBrandProps = React.ComponentPropsWithoutRef<"a"> & { asChild?: boolean }

// Token bindings mirror components/navbar.spec.json. One row of site navigation: the brand, the links, then the
// actions at the end. Below md the links move into a menu that slides in from the side.
export const navbarRootClassName = "flex min-w-0 items-center gap-lg border-b border-border bg-background-page px-lg py-sm font-sans"
// A sticky bar keeps its border and turns to thin glass (DESIGN.md 15, rules 12 and 20).
export const navbarStickyClassName = "sticky top-0 z-sticky material-thin"
// Below md the brand pushes the actions and the menu button to the end of the row.
export const navbarBrandClassName = [
  "flex shrink-0 items-center max-md:me-auto gap-sm rounded-element text-md font-medium text-text-primary [&_svg]:text-icon-primary",
  "outline-hidden transition-control duration-fast ease-standard focus-visible:focus-ring",
].join(" ")
export const navbarListClassName = "flex min-w-0 list-none items-center gap-xs p-0"
export const navbarMenuListClassName = "flex list-none flex-col gap-xs p-0"
export const navbarLinkClassName = [
  "relative flex h-element-md items-center gap-sm rounded-element px-md text-sm font-medium whitespace-nowrap text-text-secondary [&_svg]:text-icon-secondary",
  "outline-hidden transition-control duration-fast ease-standard",
  "hover:text-text-primary hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "data-current:bg-accent-muted data-current:text-text-on-muted data-current:[&_svg]:text-icon-accent",
].join(" ")
// In the menu the links are full-width rows at the touch height.
export const navbarMenuLinkClassName = "h-element-lg w-full"
export const navbarActionsClassName = "ms-auto flex shrink-0 items-center gap-sm"

type NavbarContextValue = { inMenu: boolean; close: () => void; menuLabel: string }
const NavbarContext = React.createContext<NavbarContextValue>({ inMenu: false, close: () => {}, menuLabel: "Menu" })

function Navbar({ label, menuLabel = "Menu", sticky = false, className, children, ...props }: NavbarProps) {
  const context = React.useMemo(() => ({ inMenu: false, close: () => {}, menuLabel }), [menuLabel])
  return (
    <NavbarContext.Provider value={context}>
      <nav
        aria-label={label}
        data-slot="navbar"
        data-sticky={sticky || undefined}
        className={cn(navbarRootClassName, sticky && navbarStickyClassName, className)}
        {...props}
      >
        {children}
      </nav>
    </NavbarContext.Provider>
  )
}

function NavbarBrand({ asChild = false, className, ...props }: NavbarBrandProps) {
  const Comp = asChild ? Slot : "a"
  return <Comp data-slot="navbar-brand" className={cn(navbarBrandClassName, className)} {...props} />
}

// The links show in the row from md up. Below md the same links render in a menu behind a button at the end of the
// row, so they are written once.
function NavbarLinks({ className, children, ...props }: React.ComponentPropsWithoutRef<"ul">) {
  const { menuLabel } = React.useContext(NavbarContext)
  const [open, setOpen] = React.useState(false)
  const menuContext = React.useMemo(() => ({ inMenu: true, close: () => setOpen(false), menuLabel }), [menuLabel])
  return (
    <>
      <ul data-slot="navbar-list" className={cn(navbarListClassName, "max-md:hidden", className)} {...props}>
        {children}
      </ul>
      <div data-slot="navbar-menu" className="order-last flex md:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" iconOnly aria-label={menuLabel}>
              <IconMenu size={16} />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" size="sm">
            <SheetHeader>
              <SheetTitle>{menuLabel}</SheetTitle>
            </SheetHeader>
            <NavbarContext.Provider value={menuContext}>
              <ul data-slot="navbar-menu-list" className={navbarMenuListClassName}>
                {children}
              </ul>
            </NavbarContext.Provider>
          </SheetContent>
        </Sheet>
      </div>
    </>
  )
}

function NavbarLink({ active = false, asChild = false, className, onClick, ...props }: NavbarLinkProps) {
  const { inMenu, close } = React.useContext(NavbarContext)
  const Comp = asChild ? Slot : "a"
  return (
    <li className="flex">
      <Comp
        data-slot="navbar-link"
        data-current={active || undefined}
        aria-current={active ? "page" : undefined}
        className={cn(navbarLinkClassName, inMenu && navbarMenuLinkClassName, className)}
        onClick={(event: React.MouseEvent<HTMLAnchorElement>) => {
          onClick?.(event)
          // Following a link from the menu closes it, so the new page is not hidden behind it.
          if (inMenu) close()
        }}
        {...props}
      />
    </li>
  )
}

function NavbarActions({ className, ...props }: React.ComponentPropsWithoutRef<"div">) {
  return <div data-slot="navbar-actions" className={cn(navbarActionsClassName, className)} {...props} />
}

export { Navbar, NavbarBrand, NavbarLinks, NavbarLink, NavbarActions }
