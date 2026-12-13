"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { IconChevronDown, IconMenu2 } from "@tabler/icons-react";

import { cn } from "@/registry/werewolf/lib/utils";
import {
  indicatorStyle,
  useIndicatorBox,
} from "@/registry/werewolf/lib/indicator";
import { Button } from "@/registry/werewolf/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/werewolf/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/registry/werewolf/ui/sheet";

export type NavbarProps = React.ComponentPropsWithoutRef<"nav"> & {
  label: string;
  menuLabel?: string;
  sticky?: boolean;
};

export type NavbarLinkProps = React.ComponentPropsWithoutRef<"a"> & {
  active?: boolean;
  asChild?: boolean;
};

export type NavbarBrandProps = React.ComponentPropsWithoutRef<"a"> & {
  asChild?: boolean;
};

export type NavbarMenuProps = {
  label: string;
  defaultOpen?: boolean;
  children?: React.ReactNode;
};

// The bar collapses from its own width, so a narrow column does not show the desktop row.
export const navbarRootClassName =
  "@container flex min-w-0 items-center gap-lg border-b border-border bg-background-page px-lg py-sm font-sans";
export const navbarStickyClassName = "sticky top-0 z-sticky material-thin";
export const navbarBrandClassName = [
  "relative flex shrink-0 items-center @max-sm:me-auto gap-sm rounded-element text-md font-medium text-text-primary [&_svg]:text-icon-primary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "outline-hidden transition-control duration-fast ease-standard focus-visible:focus-ring",
].join(" ");
// relative: the current link's fill (navbarIndicatorClassName) is placed inside the list.
export const navbarListClassName =
  "relative flex shrink-0 list-none items-center gap-xs p-0";
export const navbarMenuListClassName =
  "relative flex list-none flex-col gap-xs p-0";
// The current link's fill, one element that slides to the link the user picks: translate, width and height over
// duration-seat, only when the user allows motion. In the row it also marks a submenu trigger whose page is current;
// in the small-screen Sheet it marks the current link, inside an open submenu too. Links are relative, so they draw
// above it.
export const navbarIndicatorClassName =
  "pointer-events-none absolute left-0 top-0 rounded-element bg-accent-muted transition-none motion-safe:transition-[translate,width,height] duration-seat ease-seat";
export const navbarLinkClassName = [
  "relative flex h-element-md items-center gap-sm rounded-element px-md text-sm font-medium whitespace-nowrap text-text-secondary [&_svg]:text-icon-secondary",
  "outline-hidden transition-control duration-fast ease-standard",
  // The current link takes no hover: moving the pointer along the row would fade a layer in and out over the sliding
  // fill and read as a flicker. Pressing it still shows the pressed layer.
  "not-data-current:hover:text-text-primary not-data-current:hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "data-current:bg-accent-muted data-current:text-text-on-muted data-current:[&_svg]:text-icon-accent",
  // Once the list has placed its sliding fill, the current link stops drawing its own, so the fill never shows twice.
  "in-data-indicator:data-current:bg-transparent",
].join(" ");
export const navbarMenuLinkClassName =
  "h-element-lg w-full whitespace-normal text-start";
export const navbarActionsClassName =
  "ms-auto flex shrink-0 items-center gap-sm";
// Same duration as the Accordion and Collapsible chevrons, so every disclosure turns at one speed.
const navbarChevronClassName =
  "shrink-0 motion-safe:transition-transform motion-safe:duration-medium motion-safe:ease-standard";
// The submenu inside the mobile sheet grows and shrinks like Collapsible, so the links below it move instead of jumping.
// Height animates where interpolate-size is supported; elsewhere it opens in one step and still fades on exit.
const navbarSubmenuCollapseClassName = [
  "overflow-hidden",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "starting:opacity-0 motion-safe:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ");

// Keeps a closing submenu mounted until its exit animation ends, so data-[state=closed]:animate-exit-collapse can play.
function usePresence(
  open: boolean,
  nodeRef: React.RefObject<HTMLElement | null>,
) {
  const [mounted, setMounted] = React.useState(open);
  if (open && !mounted) setMounted(true);

  React.useLayoutEffect(() => {
    if (open || !mounted) return;
    const node = nodeRef.current;
    const animation = node ? getComputedStyle(node).animationName : "";
    if (!node || !animation || animation === "none") {
      setMounted(false);
      return;
    }
    const done = (event: AnimationEvent) => {
      if (event.target === node) setMounted(false);
    };
    node.addEventListener("animationend", done);
    node.addEventListener("animationcancel", done);
    return () => {
      node.removeEventListener("animationend", done);
      node.removeEventListener("animationcancel", done);
    };
  }, [open, mounted, nodeRef]);

  return mounted;
}

type NavbarContextValue = {
  inMenu: boolean;
  close: () => void;
  menuLabel: string;
  rowCollapsed: boolean;
};
const NavbarContext = React.createContext<NavbarContextValue>({
  inMenu: false,
  close: () => {},
  menuLabel: "Menu",
  rowCollapsed: false,
});

type MenuCoordinator = {
  active: boolean;
  openId: string | null;
  claim: (id: string) => void;
  release: (id: string) => void;
};

const MenuCoordinatorContext = React.createContext<MenuCoordinator>({
  active: false,
  openId: null,
  claim: () => {},
  release: () => {},
});

function useMenuCoordinator() {
  const [openId, setOpenId] = React.useState<string | null>(null);
  const claim = React.useCallback((id: string) => setOpenId(id), []);
  const release = React.useCallback((id: string) => {
    setOpenId((current) => (current === id ? null : current));
  }, []);
  const reset = React.useCallback(() => setOpenId(null), []);
  const coordinator = React.useMemo<MenuCoordinator>(
    () => ({ active: true, openId, claim, release }),
    [openId, claim, release],
  );
  return { coordinator, reset };
}

// The sheet listens for Escape on document capture, so an open disclosure cancels that and closes itself.
function submenuHandlesEscape(target: EventTarget | null) {
  let node = target instanceof Element ? target : null;
  while (node) {
    if (node.matches("[data-slot='navbar-submenu']")) return true;
    if (
      node.matches("[data-slot='navbar-submenu-trigger']") &&
      node.getAttribute("aria-expanded") === "true"
    ) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

function isSubmenuTrigger(target: EventTarget | null) {
  let node = target instanceof Element ? target : null;
  while (node) {
    if (node.matches("[data-slot='navbar-submenu-trigger']")) return true;
    node = node.parentElement;
  }
  return false;
}

function navbarRowMinPx() {
  const fontSize = Number.parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  );
  return 40 * (Number.isFinite(fontSize) && fontSize > 0 ? fontSize : 16);
}

function parsedPx(value: string) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function navbarContentWidth(element: HTMLElement) {
  const box = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  return (
    box.width -
    parsedPx(style.paddingLeft) -
    parsedPx(style.paddingRight) -
    parsedPx(style.borderLeftWidth) -
    parsedPx(style.borderRightWidth)
  );
}

function navbarRowIsNarrow(width: number) {
  return width > 0 && width < navbarRowMinPx();
}

function anotherSubmenuHasFocus(
  ownTrigger: HTMLElement | null,
  ownPanelId: string,
) {
  const active = document.activeElement;
  if (!(active instanceof Element)) return false;
  if (ownTrigger === active || ownTrigger?.contains(active)) return false;
  let node: Element | null = active;
  while (node) {
    if (node.id === ownPanelId) return false;
    if (
      node.matches("[data-slot='navbar-submenu']") ||
      node.matches("[data-slot='navbar-submenu-trigger']")
    ) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

function firstNavbarLink(node: ParentNode | null) {
  if (!node) return null;
  for (const element of node.querySelectorAll("*")) {
    if (element.matches("[data-slot='navbar-link']"))
      return element as HTMLElement;
  }
  return null;
}

function Navbar({
  label,
  menuLabel = "Menu",
  sticky = false,
  className,
  children,
  ...props
}: NavbarProps) {
  const navRef = React.useRef<HTMLElement>(null);
  const [rowCollapsed, setRowCollapsed] = React.useState(false);
  const context = React.useMemo(
    () => ({ inMenu: false, close: () => {}, menuLabel, rowCollapsed }),
    [menuLabel, rowCollapsed],
  );

  React.useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const apply = (width: number) => {
      const next = navbarRowIsNarrow(width);
      setRowCollapsed((current) => (current === next ? current : next));
    };
    apply(navbarContentWidth(nav));
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width === undefined) return;
      apply(width);
    });
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);

  return (
    <NavbarContext.Provider value={context}>
      <nav
        ref={navRef}
        aria-label={label}
        data-slot="navbar"
        data-sticky={sticky || undefined}
        className={cn(
          navbarRootClassName,
          sticky && navbarStickyClassName,
          className,
        )}
        {...props}
      >
        {children}
      </nav>
    </NavbarContext.Provider>
  );
}

function NavbarBrand({
  asChild = false,
  className,
  ...props
}: NavbarBrandProps) {
  const Comp = asChild ? Slot : "a";
  return (
    <Comp
      data-slot="navbar-brand"
      className={cn(navbarBrandClassName, className)}
      {...props}
    />
  );
}

// A list of links with one sliding fill for the current one. Its own component, so the Sheet's list measures when the
// Sheet mounts it.
function NavbarIndicatorList({
  selected,
  children,
  ...props
}: React.ComponentPropsWithoutRef<"ul"> & {
  "data-slot": string;
  selected: string;
}) {
  const listRef = React.useRef<HTMLUListElement | null>(null);
  const { box, slide } = useIndicatorBox(listRef, {
    selected,
    items:
      '[data-slot="navbar-link"],[data-slot="navbar-submenu-trigger"],[data-slot="navbar-submenu"]',
  });
  return (
    <ul ref={listRef} data-indicator={box ? "" : undefined} {...props}>
      {box && (
        <li
          data-slot="navbar-indicator"
          aria-hidden="true"
          className={navbarIndicatorClassName}
          style={indicatorStyle(box, slide, "both")}
        />
      )}
      {children}
    </ul>
  );
}

function NavbarLinks({
  className,
  children,
  ...props
}: React.ComponentPropsWithoutRef<"ul">) {
  const { menuLabel, rowCollapsed } = React.useContext(NavbarContext);
  const [open, setOpen] = React.useState(false);
  const row = useMenuCoordinator();
  const sheet = useMenuCoordinator();
  const menuContext = React.useMemo(
    () => ({
      inMenu: true,
      close: () => setOpen(false),
      menuLabel,
      rowCollapsed,
    }),
    [menuLabel, rowCollapsed],
  );

  React.useEffect(() => {
    if (rowCollapsed) row.reset();
  }, [rowCollapsed, row.reset]);
  return (
    <MenuCoordinatorContext.Provider value={row.coordinator}>
      <NavbarIndicatorList
        data-slot="navbar-list"
        // Submenus open in a Popover outside the row, so the row's fill marks the trigger whose page is current.
        selected="[data-current]"
        className={cn(navbarListClassName, "@max-sm:hidden", className)}
        {...props}
      >
        {children}
      </NavbarIndicatorList>
      <div data-slot="navbar-menu" className="order-last flex @sm:hidden">
        <Sheet
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) sheet.reset();
          }}
        >
          <SheetTrigger asChild>
            <Button variant="ghost" iconOnly aria-label={menuLabel}>
              <IconMenu2 size={16} />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="right"
            size="sm"
            onEscapeKeyDown={(event) => {
              if (submenuHandlesEscape(event.target)) event.preventDefault();
            }}
          >
            <SheetHeader>
              <SheetTitle>{menuLabel}</SheetTitle>
            </SheetHeader>
            <MenuCoordinatorContext.Provider value={sheet.coordinator}>
              <NavbarContext.Provider value={menuContext}>
                <NavbarIndicatorList
                  data-slot="navbar-menu-list"
                  // A submenu opens in place here, so the fill goes to the current link itself once it is shown.
                  selected='[data-slot="navbar-link"][data-current]'
                  className={navbarMenuListClassName}
                >
                  {children}
                </NavbarIndicatorList>
              </NavbarContext.Provider>
            </MenuCoordinatorContext.Provider>
          </SheetContent>
        </Sheet>
      </div>
    </MenuCoordinatorContext.Provider>
  );
}

function isNavbarLink(
  child: React.ReactNode,
): child is React.ReactElement<NavbarLinkProps> {
  return (
    React.isValidElement<NavbarLinkProps>(child) && child.type === NavbarLink
  );
}

function NavbarMenu({ label, defaultOpen = false, children }: NavbarMenuProps) {
  const reactId = React.useId();
  const panelId = reactId + "panel";
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLUListElement>(null);
  const collapseRef = React.useRef<HTMLDivElement>(null);
  const focusOnOpen = React.useRef(false);
  const {
    inMenu,
    close: closeParent,
    menuLabel,
    rowCollapsed,
  } = React.useContext(NavbarContext);
  const coordinator = React.useContext(MenuCoordinatorContext);
  const [localOpen, setLocalOpen] = React.useState(defaultOpen);
  const coordinated = coordinator.active;
  const open = coordinated ? coordinator.openId === reactId : localOpen;
  const { claim, release } = coordinator;
  const rowCollapsedRef = React.useRef(rowCollapsed);
  rowCollapsedRef.current = rowCollapsed;
  const submenuMounted = usePresence(inMenu && open, collapseRef);

  React.useEffect(() => {
    if (!coordinated || !defaultOpen) return;
    // A later widen must not claim again, because defaultOpen already ran.
    if (!inMenu && rowCollapsedRef.current) return;
    claim(reactId);
  }, [coordinated, defaultOpen, claim, reactId, inMenu]);

  const setPanelRef = React.useCallback((node: HTMLUListElement | null) => {
    panelRef.current = node;
    if (!node || !focusOnOpen.current) return;
    const link = firstNavbarLink(node);
    if (!link) return;
    focusOnOpen.current = false;
    link.focus();
  }, []);

  const nodes = React.Children.toArray(children).filter(
    (child) => typeof child !== "string" || child.trim() !== "",
  );
  const links = nodes.filter(isNavbarLink);
  const extras = nodes.filter((child) => !isNavbarLink(child));
  const current = links.some((link) => Boolean(link.props.active));

  function focusLink() {
    firstNavbarLink(panelRef.current)?.focus();
  }

  function setOpen(next: boolean, fromUser = false) {
    if (next) {
      if (fromUser) {
        if (open) {
          focusLink();
          return;
        }
        focusOnOpen.current = true;
      }
      if (coordinated) claim(reactId);
      else setLocalOpen(true);
      return;
    }
    focusOnOpen.current = false;
    if (coordinated) release(reactId);
    else setLocalOpen(false);
  }

  const linkContext = React.useMemo<NavbarContextValue>(
    () => ({
      inMenu: true,
      menuLabel,
      rowCollapsed,
      close: () => {
        if (coordinated) release(reactId);
        else setLocalOpen(false);
        closeParent();
      },
    }),
    [menuLabel, rowCollapsed, coordinated, release, reactId, closeParent],
  );

  function onTriggerKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true, true);
      return;
    }
    if (event.key === "Escape" && inMenu && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    }
  }

  function onPanelKeyDown(event: React.KeyboardEvent<HTMLUListElement>) {
    if (event.key !== "Escape" || !inMenu) return;
    event.preventDefault();
    event.stopPropagation();
    setOpen(false);
    triggerRef.current?.focus();
  }

  const trigger = (
    <button
      ref={triggerRef}
      type="button"
      data-slot="navbar-submenu-trigger"
      aria-expanded={open}
      aria-controls={panelId}
      data-current={current || undefined}
      className={cn(navbarLinkClassName, inMenu && navbarMenuLinkClassName)}
      onKeyDown={onTriggerKeyDown}
      onClick={inMenu ? () => setOpen(!open, !open) : undefined}
    >
      {extras}
      {label}
      <IconChevronDown
        size={16}
        aria-hidden
        className={cn(
          navbarChevronClassName,
          open && "rotate-180",
          inMenu && "ms-auto",
        )}
      />
    </button>
  );

  const panel = (
    <ul
      ref={setPanelRef}
      id={panelId}
      data-slot="navbar-submenu"
      className={cn(navbarMenuListClassName, inMenu && "ps-lg")}
      onKeyDown={onPanelKeyDown}
    >
      <NavbarContext.Provider value={linkContext}>
        {links}
      </NavbarContext.Provider>
    </ul>
  );

  if (inMenu) {
    return (
      <li className="flex flex-col">
        {trigger}
        {submenuMounted && (
          <div
            ref={collapseRef}
            data-slot="navbar-submenu-collapse"
            data-state={open ? "open" : "closed"}
            // A closing submenu stays on screen for its exit, but its links leave the tab order and the accessibility tree at once.
            inert={!open || undefined}
            className={navbarSubmenuCollapseClassName}
          >
            {panel}
          </div>
        )}
      </li>
    );
  }

  return (
    <li className="flex shrink-0">
      <Popover open={open} onOpenChange={(next) => setOpen(next, next)}>
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        <PopoverContent
          align="start"
          aria-label={label}
          className="w-auto min-w-48 p-xs"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onFocusOutside={(event) => {
            if (isSubmenuTrigger(event.target)) event.preventDefault();
          }}
          onCloseAutoFocus={(event) => {
            if (anotherSubmenuHasFocus(triggerRef.current, panelId)) {
              event.preventDefault();
            }
          }}
        >
          {panel}
        </PopoverContent>
      </Popover>
    </li>
  );
}

function NavbarLink({
  active = false,
  asChild = false,
  className,
  onClick,
  ...props
}: NavbarLinkProps) {
  const { inMenu, close } = React.useContext(NavbarContext);
  const Comp = asChild ? Slot : "a";
  return (
    <li className="flex shrink-0">
      <Comp
        data-slot="navbar-link"
        data-current={active || undefined}
        aria-current={active ? "page" : undefined}
        className={cn(
          navbarLinkClassName,
          inMenu && navbarMenuLinkClassName,
          className,
        )}
        onClick={(event: React.MouseEvent<HTMLAnchorElement>) => {
          onClick?.(event);
          // Following a link closes the sheet, so the next page is not covered.
          if (inMenu) close();
        }}
        {...props}
      />
    </li>
  );
}

function NavbarActions({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  return (
    <div
      data-slot="navbar-actions"
      className={cn(navbarActionsClassName, className)}
      {...props}
    />
  );
}

export {
  Navbar,
  NavbarBrand,
  NavbarLinks,
  NavbarLink,
  NavbarMenu,
  NavbarActions,
};
