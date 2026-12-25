import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, Directive, ElementRef, InjectionToken, Injector, TemplateRef, afterNextRender, booleanAttribute, computed, contentChild, contentChildren, effect, inject, input, model, signal, untracked, viewChild, type Signal, type WritableSignal } from "@angular/core"
import IconChevronDown from "@tabler/icons-angular/icons/IconChevronDown"
import IconMenu2 from "@tabler/icons-angular/icons/IconMenu2"

import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/angular/lib/indicator"
import type { OverlayEvent } from "@/registry/werewolf/angular/lib/overlay"
import { Part, Rest, StyledPart } from "@/registry/werewolf/angular/lib/part"
import { usePresence } from "@/registry/werewolf/angular/lib/presence"
import { Button } from "@/registry/werewolf/angular/ui/button"
import { Popover, PopoverContent, PopoverTrigger, Portal } from "@/registry/werewolf/angular/ui/popover"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/registry/werewolf/angular/ui/sheet"
import { cn } from "@/registry/werewolf/lib/utils"

// The bar collapses from its own width, so a narrow column does not show the desktop row.
export const navbarRootClassName =
  "@container flex min-w-0 items-center gap-lg border-b border-border bg-background-page px-lg py-sm font-sans"

export const navbarStickyClassName = "sticky top-0 z-sticky material-thin"

export const navbarBrandClassName = [
  "relative flex shrink-0 items-center @max-sm:me-auto gap-sm rounded-element text-md font-medium text-text-primary [&_svg]:text-icon-primary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "outline-hidden transition-control duration-fast ease-standard focus-visible:focus-ring",
].join(" ")

// relative: the current link's fill (navbarIndicatorClassName) is placed inside the list.
export const navbarListClassName =
  "relative flex shrink-0 list-none items-center gap-xs p-0"

export const navbarMenuListClassName =
  "relative flex list-none flex-col gap-xs p-0"

// The current link's fill, one element that slides to the link the user picks: translate, width and height over
// duration-seat, only when the user allows motion. In the row it also marks a submenu trigger whose page is current;
// in the small-screen Sheet it marks the current link, inside an open submenu too. Links are relative, so they draw
// above it.
export const navbarIndicatorClassName =
  "pointer-events-none absolute left-0 top-0 rounded-element bg-accent-muted transition-none motion-safe:transition-[translate,width,height] duration-seat ease-seat"

export const navbarLinkClassName = [
  "relative flex h-element-md items-center gap-sm rounded-element px-md text-sm font-medium whitespace-nowrap text-text-secondary [&_svg]:text-icon-secondary",
  "outline-hidden transition-control duration-fast ease-standard",
  // The current link takes no hover: moving the pointer along the row would fade a layer in and out over the sliding
  // fill and read as a flicker. Pressing it still shows the pressed layer.
  "not-data-current:hover:text-text-primary not-data-current:hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "data-current:bg-accent-muted data-current:text-text-on-muted data-current:[&_svg]:text-icon-accent",
  // Once the list has placed its sliding fill, the current link stops drawing its own, so the fill never shows twice.
  "in-data-indicator:data-current:bg-transparent",
].join(" ")

export const navbarMenuLinkClassName =
  "h-element-lg w-full whitespace-normal text-start"

export const navbarActionsClassName =
  "ms-auto flex shrink-0 items-center gap-sm"

// Same duration as the Accordion and Collapsible chevrons, so every disclosure turns at one speed.
export const navbarChevronClassName =
  "shrink-0 motion-safe:transition-transform motion-safe:duration-medium motion-safe:ease-standard"

// The submenu inside the mobile sheet grows and shrinks like Collapsible, so the links below it move instead of jumping.
// Height animates where interpolate-size is supported; elsewhere it opens in one step and still fades on exit.
export const navbarSubmenuCollapseClassName = [
  "overflow-hidden",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "starting:opacity-0 motion-safe:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")

// The sheet listens for Escape on document capture, so an open disclosure cancels that and closes itself.
export function submenuHandlesEscape(target: EventTarget | null) {
  let node = target instanceof Element ? target : null
  while (node) {
    if (node.matches("[data-slot='navbar-submenu']")) return true
    if (
      node.matches("[data-slot='navbar-submenu-trigger']") &&
      node.getAttribute("aria-expanded") === "true"
    ) {
      return true
    }
    node = node.parentElement
  }
  return false
}

export function isSubmenuTrigger(target: EventTarget | null) {
  let node = target instanceof Element ? target : null
  while (node) {
    if (node.matches("[data-slot='navbar-submenu-trigger']")) return true
    node = node.parentElement
  }
  return false
}

export function navbarRowMinPx() {
  const fontSize = Number.parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  )
  return 40 * (Number.isFinite(fontSize) && fontSize > 0 ? fontSize : 16)
}

function parsedPx(value: string) {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function navbarContentWidth(element: HTMLElement) {
  const box = element.getBoundingClientRect()
  const style = getComputedStyle(element)
  return (
    box.width -
    parsedPx(style.paddingLeft) -
    parsedPx(style.paddingRight) -
    parsedPx(style.borderLeftWidth) -
    parsedPx(style.borderRightWidth)
  )
}

export function navbarRowIsNarrow(width: number) {
  return width > 0 && width < navbarRowMinPx()
}

export function anotherSubmenuHasFocus(
  ownTrigger: HTMLElement | null,
  ownPanelId: string,
) {
  const active = document.activeElement
  if (!(active instanceof Element)) return false
  if (ownTrigger === active || ownTrigger?.contains(active)) return false
  let node: Element | null = active
  while (node) {
    if (node.id === ownPanelId) return false
    if (
      node.matches("[data-slot='navbar-submenu']") ||
      node.matches("[data-slot='navbar-submenu-trigger']")
    ) {
      return true
    }
    node = node.parentElement
  }
  return false
}

export function firstNavbarLink(node: ParentNode | null) {
  if (!node) return null
  for (const element of node.querySelectorAll("*")) {
    if (element.matches("[data-slot='navbar-link']"))
      return element as HTMLElement
  }
  return null
}

/** Where a copy of the links is drawn: in the row, or in the sheet that a narrow bar opens. */
type Surface = {
  readonly sheet: boolean
  /** The one submenu that is open there. */
  readonly submenu: WritableSignal<NavbarMenu | null>
  /** Following a link closes the sheet, so the next page is not covered. */
  close: () => void
}
const NAVBAR_SURFACE = new InjectionToken<Surface>("werewolf-navbar-surface")

/** The bar at the top of a site: `<nav wwNavbar label="Main">`, with a NavbarBrand, NavbarLinks and NavbarActions in it. */
@Directive({ selector: "nav[wwNavbar]", host: { "data-slot": "navbar", "[attr.aria-label]": "label()", "[attr.data-sticky]": "sticky() || null" } })
export class Navbar extends StyledPart {
  /** Names the navigation landmark, such as "Main". */
  readonly label = input.required<string>()
  /** Names the button that opens the links on a narrow bar, and the sheet they open in. Default "Menu". */
  readonly menuLabel = input("Menu")
  readonly sticky = input(false, { transform: booleanAttribute })
  protected readonly base = () => [navbarRootClassName, this.sticky() && navbarStickyClassName]

  private readonly narrow = signal(false)
  /** A bar narrower than its row needs folds its links into the sheet, measured from its own width. */
  readonly collapsed: Signal<boolean> = this.narrow.asReadonly()

  constructor() {
    super()
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const apply = (width: number) => this.narrow.set(navbarRowIsNarrow(width))
      apply(navbarContentWidth(element))
      if (typeof ResizeObserver === "undefined") return
      const observer = new ResizeObserver(([entry]) => apply(entry.contentRect.width))
      observer.observe(element)
      destroyRef.onDestroy(() => observer.disconnect())
    })
  }
}

/** The name or the mark of the site: `<a wwNavbarBrand routerLink="/">Acme</a>`. */
@Directive({ selector: "a[wwNavbarBrand]", host: { "data-slot": "navbar-brand" } })
export class NavbarBrand extends StyledPart {
  protected readonly base = navbarBrandClassName
}

/** What stands at the end of the bar, such as a Sign in button. */
@Directive({ selector: "[wwNavbarActions]", host: { "data-slot": "navbar-actions" } })
export class NavbarActions extends StyledPart {
  protected readonly base = navbarActionsClassName
}

/** The list in the sheet. It measures its current link once the sheet has drawn it. */
@Component({
  selector: "ul[wwNavbarSheetList]",
  template: `
    @if (indicator.box(); as box) {<li data-slot="navbar-indicator" aria-hidden="true" [class]="indicatorClasses" [style]="indicatorStyle(box, indicator.slide(), 'both')"></li>}
    <ng-content />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-slot": "navbar-menu-list", "[class]": "listClasses", "[attr.data-indicator]": "indicator.box() ? '' : null" },
})
export class NavbarSheetList {
  // A submenu opens in place here, so the fill goes to the current link itself once it is shown.
  protected readonly indicator = useIndicatorBox(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, { selected: '[data-slot="navbar-link"][data-current]', items: '[data-slot="navbar-link"],[data-slot="navbar-submenu-trigger"],[data-slot="navbar-submenu"]' })
  protected readonly indicatorStyle = indicatorStyle
  protected readonly indicatorClasses = navbarIndicatorClassName
  protected readonly listClasses = navbarMenuListClassName
}

/**
 * The links: a row, and a menu button that opens them in a sheet on a narrow bar. They are drawn in both, so they stand in
 * an `<ng-template>`: `<ww-navbar-links><ng-template><ww-navbar-link href="/docs">Docs</ww-navbar-link></ng-template></ww-navbar-links>`.
 */
@Component({
  selector: "ww-navbar-links",
  imports: [Button, Icon, NavbarSheetList, NgTemplateOutlet, Portal, Rest, Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger],
  template: `
    <ul #list data-slot="navbar-list" [attr.data-indicator]="indicator.box() ? '' : null" [class]="listClasses()" [wwRest]="rest">
      @if (indicator.box(); as box) {<li data-slot="navbar-indicator" aria-hidden="true" [class]="indicatorClasses" [style]="indicatorStyle(box, indicator.slide(), 'both')"></li>}
      <ng-container [ngTemplateOutlet]="links()" [ngTemplateOutletInjector]="inRow" />
    </ul>
    <div data-slot="navbar-menu" class="order-last flex @sm:hidden">
      <ng-container wwSheet [open]="open()" (openChange)="setOpen($event)">
        <button wwButton wwSheetTrigger variant="ghost" iconOnly [attr.aria-label]="navbar.menuLabel()"><svg [wwIcon]="IconMenu2" size="16"></svg></button>
        <ww-sheet-content *wwPortal side="right" size="sm" (escape)="escape($event)">
          <div wwSheetHeader><h2 wwSheetTitle>{{ navbar.menuLabel() }}</h2></div>
          <ul wwNavbarSheetList><ng-container [ngTemplateOutlet]="links()" [ngTemplateOutletInjector]="inSheet" /></ul>
        </ww-sheet-content>
      </ng-container>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarLinks extends Part {
  protected readonly links = contentChild.required(TemplateRef)

  protected readonly navbar = inject(Navbar)
  protected readonly open = signal(false)
  private readonly list = viewChild.required<ElementRef<HTMLElement>>("list")
  // A submenu opens in a Popover outside the row, so the row's fill marks the trigger whose page is current.
  protected readonly indicator = useIndicatorBox(() => this.list().nativeElement, { selected: "[data-current]", items: '[data-slot="navbar-link"],[data-slot="navbar-submenu-trigger"],[data-slot="navbar-submenu"]' })
  protected readonly indicatorStyle = indicatorStyle
  protected readonly indicatorClasses = navbarIndicatorClassName
  protected readonly listClasses = computed(() => cn(navbarListClassName, "@max-sm:hidden", this.class()))
  protected readonly IconMenu2 = IconMenu2

  private readonly rowSubmenu = signal<NavbarMenu | null>(null)
  private readonly sheetSubmenu = signal<NavbarMenu | null>(null)
  protected readonly inRow = this.surface({ sheet: false, submenu: this.rowSubmenu, close: () => {} })
  protected readonly inSheet = this.surface({ sheet: true, submenu: this.sheetSubmenu, close: () => this.setOpen(false) })

  private surface(surface: Surface) {
    return Injector.create({ providers: [{ provide: NAVBAR_SURFACE, useValue: surface }] })
  }

  protected setOpen(open: boolean) {
    this.open.set(open)
    if (!open) this.sheetSubmenu.set(null)
  }
  // An open submenu closes first, with its own Escape.
  protected escape(event: OverlayEvent<KeyboardEvent>) {
    if (submenuHandlesEscape(event.event.target)) event.preventDefault()
  }
}

/** One link: `<ww-navbar-link href="/docs" active>Docs</ww-navbar-link>`. */
@Component({
  selector: "ww-navbar-link",
  imports: [Rest],
  template: `
    <li class="flex shrink-0">
      <a data-slot="navbar-link" [attr.href]="href()" [attr.data-current]="active() || null" [attr.aria-current]="active() ? 'page' : null" [class]="classes()" [wwRest]="rest" (click)="followed()"><ng-content /></a>
    </li>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarLink extends Part {
  readonly href = input<string>()
  /** The page this link goes to is the current one. */
  readonly active = input(false, { transform: booleanAttribute })

  private readonly surface = inject(NAVBAR_SURFACE, { optional: true })
  private readonly menu = inject(NavbarMenu, { optional: true })
  protected readonly classes = computed(() => cn(navbarLinkClassName, (this.menu || this.surface?.sheet) && navbarMenuLinkClassName, this.class()))

  protected followed() {
    this.menu?.open.set(false)
    this.surface?.close()
  }
}

/** Links under one name, such as Product: `<ww-navbar-menu label="Product"><ww-navbar-link …>…</ww-navbar-link></ww-navbar-menu>`. */
@Component({
  selector: "ww-navbar-menu",
  imports: [Icon, NgTemplateOutlet, Popover, PopoverContent, PopoverTrigger, Portal],
  template: `
    <ng-template #submenu>
      <ul [id]="panelId" data-slot="navbar-submenu" [class]="submenuClasses" (keydown)="panelKeydown($event)"><ng-content /></ul>
    </ng-template>
    <ng-template #name>
      @if (icon(); as icon) {<ng-container [ngTemplateOutlet]="icon" />}{{ label() }}<svg [wwIcon]="IconChevronDown" size="16" aria-hidden="true" [class]="chevronClasses()"></svg>
    </ng-template>
    @if (sheet) {
      <li class="flex flex-col">
        <button #trigger type="button" data-slot="navbar-submenu-trigger" [attr.aria-expanded]="open()" [attr.aria-controls]="panelId" [attr.data-current]="current() || null" [class]="triggerClasses" (keydown)="triggerKeydown($event)" (click)="toggle(!open())"><ng-container [ngTemplateOutlet]="name" /></button>
        @if (present()) {
          <!-- A closing submenu stays on screen for its exit, but its links leave the tab order and the accessibility tree
               at once. -->
          <div #collapse data-slot="navbar-submenu-collapse" [attr.data-state]="open() ? 'open' : 'closed'" [attr.inert]="open() ? null : ''" [class]="collapseClasses"><ng-container [ngTemplateOutlet]="submenu" /></div>
        }
      </li>
    } @else {
      <li class="flex shrink-0">
        <ng-container wwPopover [open]="open()" (openChange)="toggle($event)">
          <button #trigger wwPopoverTrigger type="button" data-slot="navbar-submenu-trigger" [attr.data-current]="current() || null" [class]="triggerClasses" (keydown)="triggerKeydown($event)"><ng-container [ngTemplateOutlet]="name" /></button>
          <ww-popover-content *wwPortal align="start" [aria-label]="label()" class="w-auto min-w-48 p-xs" (openAutoFocus)="opened($event)" (interactOutside)="interactOutside($event)" (closeAutoFocus)="closed($event)">
            <ng-container [ngTemplateOutlet]="submenu" />
          </ww-popover-content>
        </ng-container>
      </li>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class NavbarMenu {
  /** Names the navigation landmark, such as "Main". */
  readonly label = input.required<string>()
  /** Whether the submenu shows. One is open at a time. */
  readonly open = model(false)
  /** An icon in the trigger, before the label. */
  readonly icon = contentChild("icon", { read: TemplateRef, descendants: false })
  private readonly links = contentChildren(NavbarLink, { descendants: true })

  private readonly navbar = inject(Navbar)
  private readonly surface = inject(NAVBAR_SURFACE, { optional: true })
  private readonly page = inject(DOCUMENT)
  protected readonly sheet = this.surface?.sheet ?? false
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>("trigger")
  private readonly collapse = viewChild<ElementRef<HTMLElement>>("collapse")
  protected readonly present = usePresence(
    () => this.sheet && this.open(),
    () => this.collapse()?.nativeElement,
  )
  protected readonly panelId = useId("navbar-submenu")
  protected readonly current = computed(() => this.links().some((link) => link.active()))
  // A submenu that a person opened puts focus on its first link.
  private focuses = false

  protected readonly triggerClasses = cn(navbarLinkClassName, this.sheet && navbarMenuLinkClassName)
  protected readonly submenuClasses = cn(navbarMenuListClassName, this.sheet && "ps-lg")
  protected readonly collapseClasses = navbarSubmenuCollapseClassName
  protected readonly chevronClasses = computed(() => cn(navbarChevronClassName, this.open() && "rotate-180", this.sheet && "ms-auto"))
  protected readonly IconChevronDown = IconChevronDown

  constructor() {
    const { surface } = this
    const injector = inject(Injector)
    effect(() => {
      if (this.open()) untracked(() => surface?.submenu.set(this))
    })
    effect(() => {
      const other = surface && surface.submenu() !== this
      // A bar that folds its row closes what was open in it.
      const folded = !this.sheet && this.navbar.collapsed()
      if (other || folded) untracked(() => this.open.set(false))
    })
    this.focusInPlace = () => afterNextRender(() => this.opened(), { injector })
  }
  private readonly focusInPlace: () => void

  private focusLink() {
    firstNavbarLink(this.page.getElementById(this.panelId))?.focus()
  }

  protected toggle(open: boolean) {
    this.focuses = open
    if (open && this.open()) return this.focusLink()
    this.open.set(open)
    if (open && this.sheet) this.focusInPlace()
  }
  protected opened(event?: Event) {
    event?.preventDefault()
    if (this.focuses) this.focusLink()
    this.focuses = false
  }
  // Going from one submenu to the next leaves the focus where it went.
  protected interactOutside(event: OverlayEvent) {
    if (event.event.type === "focusin" && isSubmenuTrigger(event.event.target)) event.preventDefault()
  }
  protected closed(event: Event) {
    if (anotherSubmenuHasFocus(this.trigger().nativeElement, this.panelId)) event.preventDefault()
  }

  protected triggerKeydown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      this.toggle(true)
    } else if (this.open()) this.panelKeydown(event)
  }
  protected panelKeydown(event: KeyboardEvent) {
    if (event.key !== "Escape" || !this.sheet) return
    event.preventDefault()
    event.stopPropagation()
    this.toggle(false)
    this.trigger().nativeElement.focus()
  }
}
