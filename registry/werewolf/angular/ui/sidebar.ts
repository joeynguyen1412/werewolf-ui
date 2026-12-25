import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, Directive, ElementRef, InjectionToken, Injector, TemplateRef, afterNextRender, afterRenderEffect, booleanAttribute, computed, contentChild, inject, input, model, signal, untracked, viewChild, type Signal } from "@angular/core"
import IconChevronDown from "@tabler/icons-angular/icons/IconChevronDown"
import IconLayoutSidebar from "@tabler/icons-angular/icons/IconLayoutSidebar"
import IconX from "@tabler/icons-angular/icons/IconX"

import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/angular/lib/indicator"
import { Part, Rest, StyledPart, listenAfterApp } from "@/registry/werewolf/angular/lib/part"
import { usePresence } from "@/registry/werewolf/angular/lib/presence"
import { Badge } from "@/registry/werewolf/angular/ui/badge"
import { Button } from "@/registry/werewolf/angular/ui/button"
import { Popover, PopoverContent, PopoverTrigger, Portal } from "@/registry/werewolf/angular/ui/popover"
import { Separator } from "@/registry/werewolf/angular/ui/separator"
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/registry/werewolf/angular/ui/sheet"
import { Tooltip, TooltipGroup } from "@/registry/werewolf/angular/ui/tooltip"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/sidebar.spec.json. App shell navigation: a column of sections and items beside
// the page, from the start edge by default. Below the md breakpoint the same content opens in a Sheet.
// Only the edge that faces the content draws the border; the side classes on the element add it.
// The column changes width over duration-medium when it collapses or opens, and clips what doesn't fit yet. While it
// is not a rail, its header, content and footer keep their open width, so the labels are revealed or covered by the
// moving edge instead of wrapping and truncating anew on every frame.
export const sidebarClassName = [
  "hidden h-full w-panel-sidebar shrink-0 flex-col overflow-hidden border-border bg-background-surface [--ring-offset-color:var(--color-background-surface)]",
  "transition-none motion-safe:transition-[width] duration-medium ease-standard md:flex",
].join(" ")

// Inset chrome: the column sits on the sunken canvas and its edge border turns transparent, so the width math holds.
export const sidebarInsetClassName = "border-transparent bg-background-sunken [--ring-offset-color:var(--color-background-sunken)]"

// The page content beside an inset Sidebar: one page-filled panel with the page radius, 8px from the canvas edges,
// padded spacing-2xl. Cards inside keep their surface fill and border. Below md the Sidebar is a Sheet, so the panel
// runs full bleed and keeps the bottom safe area, because nothing sits beside it.
export const sidebarInsetContentClassName = [
  "flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto bg-background-page font-sans text-text-primary [--ring-offset-color:var(--color-background-page)]",
  "p-lg pb-[calc(var(--spacing-lg)+var(--spacing-safe-bottom))]",
  "md:m-sm md:rounded-page md:border md:border-border md:p-2xl",
].join(" ")

// The open width minus the border, for the header, content and footer while the column is not a rail.
export const sidebarOpenChildrenClassName = "[&>*]:min-w-[calc(var(--size-panel-sidebar)-var(--border-width))]"

// The icon rail: one square md item plus spacing-sm on each side and the border, so it follows the touch size too
// (49px with the border on mouse, 53px on touch).
export const sidebarRailClassName = "w-[calc(var(--size-element-md)+2*var(--spacing-sm)+var(--border-width))]"

// On the rail the header, content and footer pad with spacing-sm, so a square item fits the rail exactly.
export const sidebarRailPaddingClassName = "p-sm"

// The same rail below md for a Sidebar with a SidebarBrand or the panel variant, drawn by CSS so the server markup and
// the first client render already match the viewport. Every part reads it from the data-compact attribute on the column.
export const sidebarCompactRailClassName = "max-md:w-[calc(var(--size-element-md)+2*var(--spacing-sm)+var(--border-width))]"

export const sidebarCompactPaddingClassName = "max-md:in-data-compact:p-sm"

export const sidebarCompactOpenChildrenClassName = "md:[&>*]:min-w-[calc(var(--size-panel-sidebar)-var(--border-width))]"

export const sidebarCompactItemClassName = "max-md:in-data-compact:justify-center max-md:in-data-compact:[--sidebar-item-pad:0]"

export const sidebarCompactItemIconClassName = "max-md:in-data-compact:size-element-md"

export const sidebarCompactHiddenClassName = "max-md:in-data-compact:hidden"

export const sidebarCompactScreenReaderClassName = "max-md:in-data-compact:sr-only"

export const sidebarHeaderClassName = "flex flex-col gap-sm p-md"

// relative: the current item's fill (sidebarIndicatorClassName) is placed inside the content and scrolls with it.
export const sidebarContentClassName = "relative flex min-h-0 flex-1 flex-col gap-lg overflow-y-auto p-md"

// The current item's fill, one element that slides to the item the user picks, across sections and into or out of a
// group: translate, width and height over duration-seat, only when the user allows motion. It follows the item
// without sliding when only the layout moves it (a group opening above it, the rail). Items are relative, so they draw
// above it.
export const sidebarIndicatorClassName =
  "pointer-events-none absolute left-0 top-0 rounded-element bg-accent-muted transition-none motion-safe:transition-[translate,width,height] duration-seat ease-seat"

export const sidebarFooterClassName = "mt-auto flex flex-col gap-md p-md"

export const sidebarSectionClassName = "flex flex-col gap-xs"

// The items of a section are a list; the list keeps the section's gap between items.
export const sidebarSectionListClassName = "flex flex-col gap-xs"

export const sidebarSectionLabelClassName = "px-sm py-xs font-sans text-xs font-medium text-text-secondary"

export const sidebarGroupTriggerClassName = "group w-full text-start"

export const SUBMENU_CLOSE_DELAY = 150

export const sidebarItemClassName = [
  "relative flex min-h-(--size-element-md) items-center gap-sm rounded-element px-sm",
  // A transparent layer centered on the item keeps a 36px row or rail icon a 44px target on touch, size unchanged.
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "font-sans text-sm font-medium text-text-secondary",
  "[&_svg]:shrink-0 [&_svg]:text-icon-secondary",
  // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
  "transition-control duration-fast ease-standard",
  // The current item takes no hover layer: moving the pointer across the list would fade one in and out over the
  // sliding fill and read as a flicker. Pressing it still shows the pressed layer.
  "outline-hidden not-data-active:hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "disabled:pointer-events-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
].join(" ")

// The current page: the muted accent fill DESIGN.md 5.1 lists for the active nav item, its strong text, and the accent
// icon (no icon-on-muted token exists; icon-accent is solved to 4.5:1 on accent-muted). The icon also switches to its
// fill weight. Once the content has placed its sliding fill, the item stops drawing its own, so the fill never shows twice.
// Two icons in one grid cell that cross-fade between the outline and the filled variant. Opacity still fades when the
// user asks for reduced motion, since nothing moves.
export const crossFadeIconsClassName = "grid shrink-0 *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard"

export const sidebarItemActiveClassName = "bg-accent-muted text-text-on-muted [&_svg]:text-icon-accent in-data-indicator:bg-transparent"

// On the icon rail the item centers its icon; the label moves to the Tooltip and to screen readers.
export const sidebarItemRailClassName = "justify-center px-0"

// An item with an icon is a square of the md control height on the rail, so its hover fill is square too.
export const sidebarItemRailIconClassName = "size-element-md"

// Tailwind's md breakpoint, the width where the desktop column replaces the Sheet.
export const DESKTOP_QUERY = "(width >= 48rem)"

export type SidebarCollapsible = "icon" | "offcanvas" | "none"

/** True on md and up, where the column shows instead of the Sheet. */
export function isDesktopWidth() {
  return typeof window === "undefined" || !window.matchMedia ? true : window.matchMedia(DESKTOP_QUERY).matches
}

/** Where a copy of the sidebar's content is drawn: in the column, or in the Sheet that opens on a small screen. */
type Surface = {
  /** Items show their icon only, with Tooltips. */
  readonly rail: Signal<boolean>
  readonly sheet: boolean
  readonly variant: Signal<"default" | "panel">
  /** A SidebarBrand adds itself here, so the column knows to keep its compact rail and toggle. */
  addBrand: () => () => void
}
const SIDEBAR_SURFACE = new InjectionToken<Surface>("werewolf-sidebar-surface")
/** Given by a section and a group to what is in them, which then draws its own list item. */
const SIDEBAR_LIST = new InjectionToken<true>("werewolf-sidebar-list")

// Without matchMedia (tests, old runtimes) the desktop behavior wins. The server and the first client render also assume
// desktop; the small-screen look is drawn by CSS until the real width is read, so nothing moves at hydration.
function useDesktop(changed?: (desktop: boolean) => void): Signal<boolean> {
  const desktop = signal(true)
  const destroyRef = inject(DestroyRef)
  afterNextRender(() => {
    if (!window.matchMedia) return
    const query = window.matchMedia(DESKTOP_QUERY)
    const update = () => {
      desktop.set(query.matches)
      changed?.(query.matches)
    }
    update()
    query.addEventListener("change", update)
    destroyRef.onDestroy(() => query.removeEventListener("change", update))
  })
  return desktop.asReadonly()
}

/**
 * Holds what the sidebar and the small-screen Sheet share. It draws nothing and goes around the page:
 * `<ng-container wwSidebarProvider value="overview">`.
 */
@Directive({ selector: "[wwSidebarProvider]" })
export class SidebarProvider {
  /** The selected item's value: bind it with [(value)]. An item with a value selects it when pressed. */
  readonly value = model<string>()
  /** Whether the sidebar is collapsed: bind it with [(collapsed)]. Only a SidebarTrigger changes it. */
  readonly collapsed = model(false)
  /** icon keeps a rail of icons with Tooltips; offcanvas hides the sidebar on desktop entirely; none fixes it open. */
  readonly collapsible = input<SidebarCollapsible>("icon")
  /** The edge the sidebar sits on. In a right-to-left page pass the side you want it drawn on. */
  readonly side = input<"left" | "right">("left")

  /** True when collapsible is icon and the sidebar is collapsed: items show their icon only, with Tooltips. */
  readonly rail = computed(() => this.collapsible() === "icon" && this.collapsed())
  /** The other side, where a Tooltip or a flyout has room. */
  readonly away = computed(() => (this.side() === "left" ? ("right" as const) : ("left" as const)))
  readonly mobileOpen = signal(false)
  readonly desktop = useDesktop((desktop) => {
    if (desktop) this.mobileOpen.set(false)
  })
  /** The trigger that opened the Sheet, so focus goes back to it when the Sheet closes. */
  mobileTrigger: HTMLElement | null = null
}

/** The sidebar as a part of it reads it, with what differs between the column and the Sheet. */
function useSidebar() {
  const provider = inject(SidebarProvider)
  const surface = inject(SIDEBAR_SURFACE, { optional: true })
  return { provider, surface, sheet: surface?.sheet ?? false, rail: surface?.rail ?? provider.rail }
}

/** A name read from the page, for a Tooltip that repeats what the app wrote inside the tag. */
function useText(element: () => HTMLElement | undefined): Signal<string> {
  const text = signal("")
  afterRenderEffect((onCleanup) => {
    const node = element()
    if (!node) return
    const read = () => text.set((node.textContent ?? "").replace(/\s+/g, " ").trim())
    read()
    const observer = new MutationObserver(read)
    observer.observe(node, { characterData: true, childList: true, subtree: true })
    onCleanup(() => observer.disconnect())
  })
  return text.asReadonly()
}

/** Opens and closes the sidebar: it collapses the column from md up, and opens the Sheet below it. */
@Component({
  selector: "ww-sidebar-trigger",
  imports: [Button, Icon, Rest, Tooltip],
  template: `
    <button #button wwButton variant="ghost" iconOnly [wwTooltip]="label()" [attr.aria-label]="label()" [attr.aria-expanded]="expanded()" [class]="classes()" [wwRest]="rest"><svg [wwIcon]="IconLayoutSidebar" size="16"></svg></button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarTrigger extends Part {
  /** The name of the trigger, spoken and shown in its Tooltip. */
  readonly label = input("Toggle sidebar")

  private readonly sidebar = useSidebar()
  private readonly button = viewChild.required("button", { read: ElementRef<HTMLElement> })
  protected readonly expanded = computed(() => {
    const { provider, sheet } = this.sidebar
    return sheet || !provider.desktop() ? provider.mobileOpen() : !provider.collapsed()
  })
  // On a sidebar that never collapses it shows below md only.
  protected readonly classes = computed(() => cn(this.sidebar.provider.collapsible() === "none" && "md:hidden", this.class()))
  protected readonly IconLayoutSidebar = IconLayoutSidebar

  constructor() {
    super()
    const { provider, sheet } = this.sidebar
    listenAfterApp("click", () => {
      if (sheet) provider.mobileOpen.set(false)
      else if (isDesktopWidth()) provider.collapsed.set(!provider.collapsed())
      else {
        provider.mobileTrigger = this.button().nativeElement
        provider.mobileOpen.set(true)
      }
    })
  }
}

/**
 * The column, hidden below md, and a Sheet that opens from the same edge on a small screen. Both draw the content, so it
 * stands in an `<ng-template>`: `<ww-sidebar><ng-template>…</ng-template></ww-sidebar>`.
 */
@Component({
  selector: "ww-sidebar",
  imports: [Button, Icon, NgTemplateOutlet, Portal, Rest, Sheet, SheetClose, SheetContent, SheetTitle],
  template: `
    <aside
      #aside
      data-slot="sidebar"
      style="--sidebar-item-pad: max(var(--spacing-sm),min(var(--size-element-md)/2,var(--radius-element)))"
      [attr.data-collapsible]="provider.collapsible()"
      [attr.data-variant]="variant()"
      [attr.data-inset]="inset() || null"
      [attr.data-collapsed]="provider.collapsed() || null"
      [attr.data-compact]="compact() || null"
      [attr.inert]="hidden() ? '' : null"
      [attr.aria-hidden]="hidden() || null"
      [class]="classes()"
      [wwRest]="rest"
    ><ng-container [ngTemplateOutlet]="content()" [ngTemplateOutletInjector]="inColumn" /></aside>
    <ng-container wwSheet [open]="provider.mobileOpen()" (openChange)="provider.mobileOpen.set($event)">
      <ww-sheet-content
        *wwPortal
        [side]="provider.side()"
        size="sm"
        [showCloseButton]="false"
        class="w-panel-popover gap-0 p-0"
        style="--sidebar-item-pad: max(var(--spacing-sm),min(var(--size-element-md)/2,var(--radius-element)))"
        (closeAutoFocus)="$event.preventDefault(); provider.mobileTrigger?.focus()"
      >
        <h2 wwSheetTitle class="sr-only">{{ sheetTitle() ?? "Sidebar" }}</h2>
        <!-- A SidebarBrand has a trigger that closes the Sheet. Without one the close button gets a row of its own above
             the content, so the first item never sits under it. -->
        @if (!branded()) {
          <div data-slot="sidebar-sheet-header" class="flex shrink-0 items-center gap-sm px-md pt-md">
            @if (sheetTitle()) {<span aria-hidden="true" data-slot="sidebar-sheet-title" class="min-w-0 flex-1 truncate px-sm font-sans text-sm font-medium text-text-primary">{{ sheetTitle() }}</span>}
            <button wwButton wwSheetClose variant="ghost" iconOnly aria-label="Close sidebar" class="ms-auto"><svg [wwIcon]="IconX" size="16" aria-hidden="true"></svg></button>
          </div>
        }
        <ng-container [ngTemplateOutlet]="content()" [ngTemplateOutletInjector]="inSheet" />
      </ww-sheet-content>
    </ng-container>
  `,
  // On the rail, once one item's name has shown, the next one shows at once.
  hostDirectives: [TooltipGroup],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Sidebar extends Part {
  /** panel keeps a compact mobile rail with an internal toggle in SidebarBrand. */
  readonly variant = input<"default" | "panel">("default")
  /** Sits on the sunken canvas with no visible edge, beside a SidebarInset that holds the page content. */
  readonly inset = input(false, { transform: booleanAttribute })
  /** Names the Sheet below md. Without a SidebarBrand it also shows beside the Sheet's close button. */
  readonly sheetTitle = input<string>()
  protected readonly content = contentChild.required(TemplateRef)

  protected readonly provider = inject(SidebarProvider)
  private readonly aside = viewChild.required<ElementRef<HTMLElement>>("aside")
  private readonly brands = signal(0)
  protected readonly branded = computed(() => this.brands() > 0)
  protected readonly compact = computed(() => this.variant() === "panel" || this.branded())
  private readonly away = computed(() => this.provider.collapsible() === "offcanvas" && this.provider.collapsed())
  private readonly rail = computed(() => this.provider.rail() || (this.branded() && this.away()) || (this.compact() && !this.provider.desktop()))
  protected readonly hidden = computed(() => this.away() && !this.branded())

  // When the column collapses to the rail, its contents keep the open layout until the width has finished moving, so the
  // moving edge covers the labels instead of the items jumping to the rail layout on the first frame. Opening, the open
  // layout comes back at once and the edge reveals it. Without a running width transition (reduced motion, a hidden
  // column) the rail layout comes at once; a timer covers a transition that never reports its end.
  private readonly settledRail = signal<boolean | null>(null)
  private readonly shownRail = computed(() => this.settledRail() ?? this.rail())

  protected readonly inColumn = this.surface(this.shownRail, false)
  protected readonly inSheet = this.surface(signal(false), true)
  protected readonly classes = computed(() => {
    const compact = this.compact()
    return cn(
      sidebarClassName,
      this.provider.side() === "left" ? "border-e" : "border-s",
      this.inset() && sidebarInsetClassName,
      compact && "flex",
      compact && sidebarCompactRailClassName,
      this.rail() && sidebarRailClassName,
      !this.shownRail() && (compact ? sidebarCompactOpenChildrenClassName : sidebarOpenChildrenClassName),
      this.branded() && this.away() && "[&_[data-slot=sidebar-content]]:hidden [&_[data-slot=sidebar-footer]]:hidden",
      this.hidden() && "w-0 border-transparent",
      this.class(),
    )
  })
  protected readonly IconX = IconX

  constructor() {
    super()
    let before: boolean | null = null
    afterRenderEffect((onCleanup) => {
      const rail = this.rail()
      const first = before === null
      before = rail
      if (first || !rail) return this.settledRail.set(rail)
      if (untracked(this.settledRail)) return
      const aside = this.aside().nativeElement
      const { transitionProperty, transitionDuration } = getComputedStyle(aside)
      const index = transitionProperty.split(",").findIndex((name) => name.trim() === "width")
      const durations = transitionDuration.split(",")
      // The duration list repeats when it is shorter than the property list.
      const duration = index < 0 ? 0 : parseFloat(durations[index % durations.length]) || 0
      if (!duration) return this.settledRail.set(true)
      const stop = new AbortController()
      const finish = () => {
        stop.abort()
        clearTimeout(timer)
        this.settledRail.set(true)
      }
      const timer = setTimeout(finish, duration * 1000 + 100)
      for (const type of ["transitionend", "transitioncancel"] as const)
        aside.addEventListener(type, (event) => event.target === aside && event.propertyName === "width" && finish(), { signal: stop.signal })
      onCleanup(() => {
        stop.abort()
        clearTimeout(timer)
      })
    })
  }

  private surface(rail: Signal<boolean>, sheet: boolean) {
    const addBrand = () => {
      this.brands.update((count) => count + 1)
      return () => this.brands.update((count) => count - 1)
    }
    return Injector.create({ providers: [{ provide: SIDEBAR_SURFACE, useValue: { rail, sheet, variant: this.variant, addBrand } satisfies Surface }] })
  }
}

/** The page beside a sidebar with `inset`: `<main wwSidebarInset>`. */
@Directive({ selector: "[wwSidebarInset]", host: { "data-slot": "sidebar-inset" } })
export class SidebarInset extends StyledPart {
  protected readonly base = sidebarInsetContentClassName
}

/** What stays at the top, such as a SidebarBrand. */
@Directive({ selector: "[wwSidebarHeader]", host: { "data-slot": "sidebar-header" } })
export class SidebarHeader extends StyledPart {
  private readonly surface = inject(SIDEBAR_SURFACE, { optional: true })
  protected readonly base = () => [sidebarHeaderClassName, this.surface?.rail() && sidebarRailPaddingClassName, sidebarCompactPaddingClassName]
}

/** The name and the logo of the workspace, with the button that opens and closes the sidebar. */
@Component({
  selector: "ww-sidebar-brand",
  imports: [NgTemplateOutlet, Rest, SidebarTrigger],
  template: `
    <div data-slot="sidebar-brand" [class]="classes()" [wwRest]="rest">
      @if (!sidebar.rail()) {
        <span data-slot="sidebar-logo" aria-hidden="true" [class]="logoClasses">@if (logo(); as logo) {<ng-container [ngTemplateOutlet]="logo" />} @else {W}</span>
      }
      <span [class]="nameClasses()">{{ name() }}</span>
      <ww-sidebar-trigger [label]="label()" [class]="triggerClasses()" />
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarBrand extends Part {
  readonly name = input.required<string>()
  /** A custom logo. Without it the header shows a neutral placeholder. */
  readonly logo = contentChild("logo", { read: TemplateRef, descendants: false })

  protected readonly sidebar = useSidebar()
  protected readonly label = computed(() => {
    const { provider, sheet } = this.sidebar
    return sheet ? "Close sidebar" : provider.desktop() && !provider.collapsed() ? "Collapse sidebar" : "Expand sidebar"
  })
  protected readonly classes = computed(() => cn("flex items-center gap-sm", this.class()))
  protected readonly logoClasses = cn("flex size-element-md shrink-0 items-center justify-center rounded-element border border-border bg-background-raised font-sans text-xs font-medium text-text-secondary", sidebarCompactHiddenClassName)
  protected readonly nameClasses = computed(() => (this.sidebar.rail() ? "sr-only" : cn("min-w-0 flex-1 truncate font-sans text-sm font-medium text-text-primary", sidebarCompactScreenReaderClassName)))
  protected readonly triggerClasses = computed(() => cn("shrink-0", !this.sidebar.rail() && "ms-auto max-md:in-data-compact:ms-0"))

  constructor() {
    super()
    const remove = this.sidebar.surface?.addBrand()
    if (remove) inject(DestroyRef).onDestroy(remove)
  }
}

/** What scrolls: the sidebar's one navigation landmark, `<nav wwSidebarContent>`. Its sections are named groups in it. */
@Component({
  selector: "nav[wwSidebarContent]",
  template: `
    @if (indicator.box(); as box) {<span data-slot="sidebar-indicator" aria-hidden="true" [class]="indicatorClasses" [style]="indicatorStyle(box, indicator.slide(), 'both')"></span>}
    <ng-content />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-slot": "sidebar-content", "[attr.aria-label]": "label()", "[attr.data-indicator]": "indicator.box() ? '' : null" },
})
export class SidebarContent extends StyledPart {
  /** Names the navigation landmark the content is. Pass another name when the page has more than one navigation. */
  readonly label = input("Main")

  private readonly surface = inject(SIDEBAR_SURFACE, { optional: true })
  // Null while no item here is current, while the current item is inside a closed group, and without layout: the current
  // item then draws its own fill.
  protected readonly indicator = useIndicatorBox(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, {
    selected: '[data-slot="sidebar-item"][aria-current="page"]',
    items: '[data-slot="sidebar-item"],[data-slot="sidebar-group-content"],[data-slot="sidebar-section"]',
  })
  protected readonly indicatorStyle = indicatorStyle
  protected readonly indicatorClasses = sidebarIndicatorClassName
  protected readonly base = () => [sidebarContentClassName, this.surface?.rail() && sidebarRailPaddingClassName, sidebarCompactPaddingClassName]
}

/** What stays at the bottom, under a line. */
@Component({
  selector: "footer[wwSidebarFooter]",
  imports: [Separator],
  template: `
    <ww-separator />
    <div data-slot="sidebar-footer-actions" class="flex flex-col gap-sm"><ng-content /></div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-slot": "sidebar-footer" },
})
export class SidebarFooter extends StyledPart {
  private readonly surface = inject(SIDEBAR_SURFACE, { optional: true })
  protected readonly base = () => [sidebarFooterClassName, this.surface?.rail() && sidebarRailPaddingClassName, sidebarCompactPaddingClassName]
}

/** A named group of items: labelled by its heading, or by aria-label on the rail, where the heading is hidden. */
@Component({
  selector: "[wwSidebarSection]",
  template: `
    @if (heading()) {<div [id]="labelId" data-slot="sidebar-section-label" [class]="labelClasses" style="padding-inline: var(--sidebar-item-pad)">{{ label() }}</div>}
    <ul data-slot="sidebar-section-list" [class]="listClasses"><ng-content /></ul>
  `,
  providers: [{ provide: SIDEBAR_LIST, useValue: true }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "data-slot": "sidebar-section",
    "[attr.role]": "label() ? 'group' : null",
    "[attr.aria-labelledby]": "heading() ? labelId : null",
    "[attr.aria-label]": "label() && !heading() ? label() : null",
  },
})
export class SidebarSection extends StyledPart {
  /** Names the group for screen readers and shows as its heading. Hidden on the icon rail. */
  readonly label = input<string>()

  private readonly sidebar = useSidebar()
  protected readonly heading = computed(() => Boolean(this.label()) && !this.sidebar.rail())
  protected readonly labelId = useId("sidebar-section")
  protected readonly base = sidebarSectionClassName
  protected readonly labelClasses = cn(sidebarSectionLabelClassName, sidebarCompactHiddenClassName)
  protected readonly listClasses = sidebarSectionListClassName
}

/**
 * Items under one heading that opens and closes in place. On the rail of a panel sidebar it opens as a flyout beside the
 * rail instead, on hover or on a press; on any other rail, pressing it opens the sidebar.
 */
@Component({
  selector: "ww-sidebar-group",
  imports: [Icon, NgTemplateOutlet, Popover, PopoverContent, PopoverTrigger, Portal, Rest, Tooltip],
  template: `
    <ng-template #items><ng-content /></ng-template>
    <ng-template #group>
      @if (flyout()) {
        <div data-slot="sidebar-group" [class]="classes()" [wwRest]="rest">
          <ng-container wwPopover [(open)]="flyoutOpen">
            <button
              wwPopoverTrigger
              type="button"
              data-slot="sidebar-group-trigger"
              [attr.aria-label]="label()"
              [disabled]="disabled()"
              [class]="flyoutTriggerClasses"
              (pointerenter)="hoverOpen($event)"
              (pointerleave)="closeLater()"
              (pointerdown)="focuses = true"
              (keydown)="focuses = true"
              (click)="pressOpen($event)"
            ><ng-container [ngTemplateOutlet]="leadingIcon() ?? null" /><span class="sr-only">{{ label() }}</span></button>
            <ww-popover-content
              *wwPortal
              data-slot="sidebar-submenu"
              [aria-label]="label()"
              [side]="sidebar.provider.away()"
              align="start"
              class="w-56 p-sm"
              style="--sidebar-item-pad: max(var(--spacing-sm),min(var(--size-element-md)/2,var(--radius-element)))"
              (pointerenter)="cancelClose()"
              (pointerleave)="closeLater()"
              (pointerdown)="focuses = true"
              (keydown)="focuses = true"
              (openAutoFocus)="flyoutOpened($event)"
              (closeAutoFocus)="focuses || $event.preventDefault()"
            >
              <p class="px-sm py-xs font-sans text-xs font-medium text-text-secondary" style="padding-inline: var(--sidebar-item-pad)">{{ label() }}</p>
              <ul class="flex flex-col gap-sm"><ng-container [ngTemplateOutlet]="items" /></ul>
            </ww-popover-content>
          </ng-container>
        </div>
      } @else {
        <div data-slot="sidebar-group" data-orientation="vertical" [class]="classes()" [wwRest]="rest">
          <div data-orientation="vertical" [attr.data-state]="state()" [attr.data-disabled]="disabled() ? '' : null">
            <h3 data-orientation="vertical" [attr.data-state]="state()" [attr.data-disabled]="disabled() ? '' : null">
              <button
                type="button"
                data-slot="sidebar-group-trigger"
                data-orientation="vertical"
                [id]="triggerId"
                [attr.aria-controls]="shown() ? contentId : null"
                [attr.aria-expanded]="shown()"
                [attr.aria-label]="label()"
                [attr.data-state]="state()"
                [attr.data-disabled]="disabled() ? '' : null"
                [disabled]="disabled()"
                [wwTooltip]="rail() ? label() : null"
                [tooltipSide]="sidebar.provider.away()"
                [class]="triggerClasses()"
                [style.padding-inline]="rail() ? null : 'var(--sidebar-item-pad)'"
                (click)="toggle()"
              ><ng-container [ngTemplateOutlet]="leadingIcon() ?? null" /><span [class]="labelClasses()">{{ label() }}</span>@if (!rail()) {<svg [wwIcon]="IconChevronDown" size="16" aria-hidden="true" [class]="chevronClasses"></svg>}</button>
            </h3>
            <!-- A closed group keeps its region, hidden and empty, once its closing animation ends. -->
            <div
              #region
              role="region"
              data-orientation="vertical"
              data-slot="sidebar-group-content"
              [id]="contentId"
              [attr.data-state]="state()"
              [attr.data-disabled]="disabled() ? '' : null"
              [attr.hidden]="present() ? null : ''"
              [attr.aria-labelledby]="triggerId"
              [attr.inert]="shown() ? null : ''"
              [attr.aria-hidden]="!shown() || null"
              [class]="regionClasses"
            >
              @if (present()) {
                <!-- Nested labels line up with the trigger label: ms-md + ps-lg equals the 20px icon plus gap-sm, and both
                     rows use the same inline padding. The rail sits on that icon's center (the padding plus half of
                     size-icon-lg, from the list's ms-md). The end padding keeps each focus ring inside the clipping
                     content. -->
                <ul
                  class="relative ms-md flex flex-col gap-xs py-xs ps-lg pe-sm before:absolute before:inset-y-0 before:border-s before:border-border before:left-(--sidebar-rail)"
                  style="--sidebar-rail: calc(var(--sidebar-item-pad) + var(--size-icon-lg) / 2 - var(--spacing-md))"
                ><ng-container [ngTemplateOutlet]="items" /></ul>
              }
            </div>
          </div>
        </div>
      }
    </ng-template>
    @if (inList) {<li><ng-container [ngTemplateOutlet]="group" /></li>} @else {<ng-container [ngTemplateOutlet]="group" />}
  `,
  providers: [{ provide: SIDEBAR_LIST, useValue: true }],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarGroup extends Part {
  readonly label = input.required<string>()
  /** Whether the items show: bind it with [(open)]. */
  readonly open = model(false)
  readonly disabled = input(false, { transform: booleanAttribute })
  /** The icon before the label, and the whole trigger on the rail. */
  readonly leadingIcon = contentChild("leadingIcon", { read: TemplateRef, descendants: false })

  protected readonly sidebar = useSidebar()
  protected readonly rail = this.sidebar.rail
  protected readonly inList = inject(SIDEBAR_LIST, { optional: true, skipSelf: true }) ?? false
  // On the rail the items stay closed, whatever the group's own state.
  protected readonly shown = computed(() => !this.rail() && this.open())
  protected readonly state = computed(() => (this.shown() ? "open" : "closed"))
  protected readonly triggerId = useId("sidebar-group-trigger")
  protected readonly contentId = useId("sidebar-group")
  private readonly region = viewChild<ElementRef<HTMLElement>>("region")
  protected readonly present = usePresence(this.shown, () => this.region()?.nativeElement)

  protected readonly classes = computed(() => cn(this.class()))
  protected readonly triggerClasses = computed(() => cn(sidebarItemClassName, sidebarGroupTriggerClassName, sidebarCompactItemClassName, "max-md:in-data-compact:w-element-md", this.rail() && "w-element-md justify-center px-0"))
  protected readonly labelClasses = computed(() => (this.rail() ? "sr-only" : cn("min-w-0 flex-1 truncate", sidebarCompactScreenReaderClassName)))
  protected readonly flyoutTriggerClasses = cn(sidebarItemClassName, sidebarGroupTriggerClassName, sidebarItemRailClassName, sidebarItemRailIconClassName)
  protected readonly chevronClasses = cn("transition-none motion-safe:transition-transform duration-medium ease-standard group-data-[state=open]:rotate-180", sidebarCompactHiddenClassName)
  protected readonly regionClasses = cn(
    "overflow-hidden [interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:h-0 data-[state=closed]:animate-exit-collapse",
    sidebarCompactHiddenClassName,
  )
  protected readonly IconChevronDown = IconChevronDown

  protected toggle() {
    const { provider } = this.sidebar
    if (this.rail()) {
      if (provider.desktop()) provider.collapsed.set(false)
      else provider.mobileOpen.set(true)
    }
    this.open.set(!this.shown())
  }

  readonly flyout = computed(() => this.rail() && this.sidebar.surface?.variant() === "panel" && this.sidebar.provider.desktop())
  protected readonly flyoutOpen = signal(false)
  private readonly popover = viewChild(Popover)
  private readonly page = inject(DOCUMENT)
  private closeTimer: ReturnType<typeof setTimeout> | undefined
  // Focus moves into the flyout only when the keyboard or a press opened it, not a passing pointer.
  protected focuses = false

  constructor() {
    super()
    inject(DestroyRef).onDestroy(() => this.cancelClose())
  }

  private panel() {
    const popover = this.popover()
    return popover ? this.page.getElementById(popover.contentId) : null
  }
  private focusFirst() {
    const controls = Array.from(this.panel()?.querySelectorAll<HTMLElement>("button,a[href]") ?? [])
    controls.find((control) => !control.hasAttribute("disabled") && control.getAttribute("aria-disabled") !== "true")?.focus()
  }
  protected cancelClose() {
    clearTimeout(this.closeTimer)
  }
  protected closeLater() {
    this.cancelClose()
    this.closeTimer = setTimeout(() => {
      if (!this.panel()?.contains(this.page.activeElement)) this.flyoutOpen.set(false)
    }, SUBMENU_CLOSE_DELAY)
  }
  protected hoverOpen(event: PointerEvent) {
    this.cancelClose()
    if (this.disabled() || event.pointerType === "touch") return
    if (!this.flyoutOpen()) this.focuses = false
    this.flyoutOpen.set(true)
  }
  // A press leaves an open flyout open and goes to its first item.
  protected pressOpen(event: Event) {
    event.preventDefault()
    this.focuses = true
    if (this.flyoutOpen()) this.focusFirst()
    else this.flyoutOpen.set(true)
  }
  protected flyoutOpened(event: Event) {
    event.preventDefault()
    if (this.focuses) this.focusFirst()
  }
  closeFlyout() {
    this.flyoutOpen.set(false)
  }
}

/**
 * One destination: `<ww-sidebar-item value="reports" href="/reports">Reports</ww-sidebar-item>`. A link with `href`, a
 * button without it. `<ng-template #leadingIcon>` holds its icon and `#leadingIconOn` the filled one for the current page.
 */
@Component({
  selector: "ww-sidebar-item",
  imports: [Badge, NgTemplateOutlet, Rest, Tooltip],
  template: `
    <ng-template #label><ng-content /></ng-template>
    <ng-template #inside>
      @if (leadingIcon() && leadingIconOn()) {
        <!-- Both stay mounted in one cell and cross-fade, so the outline leaves as the fill arrives. -->
        <span data-slot="sidebar-item-icons" aria-hidden="true" [class]="iconsClasses">
          <span class="inline-flex" [class.opacity-0]="current()"><ng-container [ngTemplateOutlet]="leadingIcon()!" /></span>
          <span class="inline-flex" [class.opacity-0]="!current()"><ng-container [ngTemplateOutlet]="leadingIconOn()!" /></span>
        </span>
      } @else {
        <ng-container [ngTemplateOutlet]="(current() && leadingIconOn()) || leadingIcon() || null" />
      }
      @if (rail() && leadingIcon()) {
        <span #words class="sr-only"><ng-container [ngTemplateOutlet]="label" />{{ countText() }}</span>
      } @else {
        <span #words data-slot="sidebar-item-label" [class]="labelClasses()"><ng-container [ngTemplateOutlet]="label" /></span>
        @if (count() !== undefined) {<span wwBadge data-slot="sidebar-item-count" [class]="countClasses()">{{ count() }}</span>}
      }
    </ng-template>
    <ng-template #item>
      @if (href() !== undefined) {
        <a
          data-slot="sidebar-item"
          [attr.href]="disabled() ? null : href()"
          [attr.data-active]="current() || null"
          [attr.data-value]="value()"
          [attr.aria-current]="current() ? 'page' : null"
          [attr.aria-disabled]="disabled() || null"
          [attr.tabindex]="disabled() ? -1 : null"
          [wwTooltip]="disabled() ? null : hint()"
          [tooltipSide]="sidebar.provider.away()"
          [class]="classes()"
          [style.padding-inline]="rail() ? null : 'var(--sidebar-item-pad)'"
          [wwRest]="rest"
          (click)="activate($event)"
        ><ng-container [ngTemplateOutlet]="inside" /></a>
      } @else {
        <button
          type="button"
          data-slot="sidebar-item"
          [disabled]="disabled()"
          [attr.data-active]="current() || null"
          [attr.data-value]="value()"
          [attr.aria-current]="current() ? 'page' : null"
          [attr.aria-disabled]="disabled() || null"
          [attr.tabindex]="disabled() ? -1 : null"
          [wwTooltip]="disabled() ? null : hint()"
          [tooltipSide]="sidebar.provider.away()"
          [class]="classes()"
          [style.padding-inline]="rail() ? null : 'var(--sidebar-item-pad)'"
          [wwRest]="rest"
          (click)="activate($event)"
        ><ng-container [ngTemplateOutlet]="inside" /></button>
      }
    </ng-template>
    <ng-template #entry>
      @if (rail() && disabled()) {
        <!-- A disabled item takes no pointer events and leaves the tab order, so a wrapper has the Tooltip: hovering it
             still shows the name on the rail. -->
        <span data-slot="sidebar-item-tooltip-host" class="flex w-fit" [wwTooltip]="hint()" [tooltipSide]="sidebar.provider.away()"><ng-container [ngTemplateOutlet]="item" /></span>
      } @else {
        <ng-container [ngTemplateOutlet]="item" />
      }
    </ng-template>
    @if (inList) {<li><ng-container [ngTemplateOutlet]="entry" /></li>} @else {<ng-container [ngTemplateOutlet]="entry" />}
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarItem extends Part {
  /** Identifies this item for selection managed by SidebarProvider. */
  readonly value = input<string>()
  /** The page this item points to. Without it, the item whose value the SidebarProvider holds is the current one. */
  readonly active = input<boolean | undefined, unknown>(undefined, { transform: (value) => (value === undefined ? undefined : booleanAttribute(value)) })
  /** With it the item is a link; without it a button, so it still works before routing exists. */
  readonly href = input<string>()
  /** A number after the label, shown in a Badge. On the rail it moves into the Tooltip. */
  readonly count = input<number | string>()
  readonly disabled = input(false, { transform: booleanAttribute })
  /** The Tabler icon before the label. */
  readonly leadingIcon = contentChild("leadingIcon", { read: TemplateRef, descendants: false })
  /** The filled-variant icon for the active item (Tabler: IconHomeFilled); falls back to leadingIcon. */
  readonly leadingIconOn = contentChild("leadingIconOn", { read: TemplateRef, descendants: false })

  protected readonly sidebar = useSidebar()
  private readonly group = inject(SidebarGroup, { optional: true })
  protected readonly inList = inject(SIDEBAR_LIST, { optional: true }) ?? false
  // Beside the rail, a flyout shows its items whole.
  protected readonly rail = computed(() => this.sidebar.rail() && !this.group?.flyout())
  protected readonly current = computed(() => this.active() ?? (this.value() !== undefined && this.value() === this.sidebar.provider.value()))
  protected readonly countText = computed(() => (this.count() === undefined ? "" : ` (${this.count()})`))
  private readonly words = viewChild<ElementRef<HTMLElement>>("words")
  private readonly text = useText(() => (this.rail() ? this.words()?.nativeElement : undefined))
  protected readonly hint = computed(() => {
    if (!this.rail()) return null
    // With an icon the words already hold the count.
    return this.leadingIcon() ? this.text() : this.text() + this.countText()
  })
  protected readonly classes = computed(() => {
    const [rail, icon] = [this.rail(), Boolean(this.leadingIcon())]
    return cn(
      sidebarItemClassName,
      !rail && "w-full text-start",
      this.current() && sidebarItemActiveClassName,
      rail && sidebarItemRailClassName,
      rail && icon && sidebarItemRailIconClassName,
      sidebarCompactItemClassName,
      icon && sidebarCompactItemIconClassName,
      this.disabled() && "pointer-events-none text-text-disabled [&_svg]:text-icon-disabled",
      this.class(),
    )
  })
  protected readonly labelClasses = computed(() => cn("truncate", this.leadingIcon() && sidebarCompactScreenReaderClassName))
  protected readonly countClasses = computed(() => cn("ms-auto", this.leadingIcon() && sidebarCompactScreenReaderClassName))
  protected readonly iconsClasses = crossFadeIconsClassName

  protected activate(event: Event) {
    if (this.disabled()) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    const { provider } = this.sidebar
    const value = this.value()
    if (value !== undefined) provider.value.set(value)
    // Picking a destination closes the flyout or the Sheet it was in.
    this.group?.closeFlyout()
    provider.mobileOpen.set(false)
  }
}
