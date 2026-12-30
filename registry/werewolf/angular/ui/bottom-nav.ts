import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, ElementRef, TemplateRef, afterRenderEffect, booleanAttribute, computed, contentChild, inject, input, numberAttribute, viewChild } from "@angular/core"

import { indicatorStyle, useIndicatorBox, type IndicatorBox } from "@/registry/werewolf/angular/lib/indicator"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { Badge } from "@/registry/werewolf/angular/ui/badge"
import { enableMaterialRefraction, refractMaterial } from "@/registry/werewolf/lib/material"
import { cn } from "@/registry/werewolf/lib/utils"

export const bottomNavClassName = "fixed inset-x-0 bottom-0 z-sticky pointer-events-none pl-[calc(var(--spacing-md)+var(--spacing-safe-left))] pr-[calc(var(--spacing-md)+var(--spacing-safe-right))] pb-safe-bottom md:hidden"

export const bottomNavItemClassName = [
  "group/navitem relative flex min-h-(--size-element-xl) w-full flex-col items-center justify-center gap-2xs rounded-full px-xs py-xs",
  "font-sans text-xs font-medium tracking-body text-text-secondary outline-hidden transition-control duration-fast ease-standard",
  "motion-safe:active:scale-pressed focus-visible:focus-ring",
  "in-data-active:overlay-pressed",
  "in-data-indicator:bg-transparent in-data-indicator:bg-none in-data-indicator:shadow-none",
].join(" ")

// Hover recolors the label and icon of an item that is not selected, on a fine pointer only. No overlay: one under the
// sliding indicator flashed on every tap (Joey, 2026-11-30).
export const bottomNavIconClassName = "relative inline-flex [&_svg]:shrink-0 [&_svg]:text-icon-secondary [&_svg]:transition-[color] [&_svg]:duration-fast [&_svg]:ease-standard pointer-fine:not-in-data-active:group-hover/navitem:[&_svg]:text-icon-primary data-active:[&_svg]:text-icon-primary"

export const bottomNavIconsClassName = "grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard"

export const bottomNavLabelClassName = "max-w-full truncate font-sans text-xs font-medium text-text-secondary transition-[color] duration-fast ease-standard pointer-fine:not-in-data-active:group-hover/navitem:text-text-primary in-data-active:text-text-primary"

export const bottomNavListClassName = "relative isolate pointer-events-auto mx-auto mb-sm flex w-full max-w-panel-lg items-stretch gap-xs rounded-full px-md py-xs"

// chrome keeps text contrast only over the system's own surfaces. thin is solved for 4.5:1 over any backdrop, so it is
// the one to use over photos, video or a feed of user content.
export const bottomNavMaterialClassNames = {
  chrome: "material-chrome",
  thin: "material-thin shadow-med",
} as const

export type BottomNavMaterial = keyof typeof bottomNavMaterialClassNames

export const bottomNavIndicatorClassName = "pointer-events-none absolute left-0 top-xs bottom-xs rounded-full overlay-pressed transition-none motion-safe:transition-[translate,width] duration-seat ease-seat"

export const bottomNavBadgeClassName = "absolute start-md -top-sm h-inline-xs min-h-inline-xs min-w-inline-xs rounded-full bg-danger px-xs text-text-on-danger leading-none"

export const bottomNavDotClassName = "absolute -end-2xs -top-2xs"

/**
 * The main places of an app, at the bottom of a phone:
 * `<ww-bottom-nav value="/inbox"><ww-bottom-nav-item href="/inbox" label="Inbox"><ng-template #icon>…</ng-template></ww-bottom-nav-item></ww-bottom-nav>`.
 */
@Component({
  selector: "ww-bottom-nav",
  imports: [Rest],
  template: `
    <nav data-slot="bottom-nav" [attr.aria-label]="label()" [class]="classes()" [wwRest]="rest">
      <ul #list data-slot="bottom-nav-list" [attr.data-material]="material()" [attr.data-indicator]="indicator.box() ? '' : null" [class]="listClasses()">
        @if (indicator.box(); as box) {<li data-slot="bottom-nav-indicator" aria-hidden="true" [class]="indicatorClasses" [style]="indicatorStyle(pillBox(box), indicator.slide(), 'x')"></li>}
        <ng-content />
      </ul>
    </nav>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BottomNav extends Part {
  /** Names the navigation for screen readers. Default "Main". */
  readonly label = input("Main")
  /** The href of the current item. Without it each item's active decides. */
  readonly value = input<string>()
  /** Shows each item's label under its icon. Default true. */
  readonly showLabels = input(true, { transform: booleanAttribute })
  /** The name of an item with a count. Default "{label}, {count} new". */
  readonly countLabel = input((label: string, count: number) => `${label}, ${count} new`)
  /** The name of an item with a dot. Default "{label}, new". */
  readonly dotLabel = input((label: string) => `${label}, new`)
  readonly material = input<BottomNavMaterial>("chrome")

  private readonly list = viewChild.required<ElementRef<HTMLElement>>("list")
  // Measured from the current link, so the pill follows it in either direction and through any width.
  protected readonly indicator = useIndicatorBox(() => this.list().nativeElement, {
    selected: '[data-slot="bottom-nav-item"][aria-current="page"]',
    items: '[data-slot="bottom-nav-item"]',
  })
  protected readonly indicatorStyle = indicatorStyle
  protected readonly classes = computed(() => cn(bottomNavClassName, this.class()))
  protected readonly listClasses = computed(() => cn(bottomNavListClassName, bottomNavMaterialClassNames[this.material()]))
  protected readonly indicatorClasses = bottomNavIndicatorClassName

  protected pillBox(box: IndicatorBox): IndicatorBox {
    const container = this.list().nativeElement
    if (container.clientWidth <= 0) return box
    const style = getComputedStyle(container)
    const inset = parseFloat(style.paddingTop) || 0
    const overhang = Math.max(0, (parseFloat(style.paddingLeft) || 0) - inset)
    if (overhang <= 0) return box
    const minX = inset
    const maxRight = container.clientWidth - inset
    const left = Math.max(minX, box.x - overhang)
    const right = Math.min(maxRight, box.x + box.width + overhang)
    if (right <= left) return box
    return { ...box, x: left, width: right - left }
  }

  constructor() {
    super()
    afterRenderEffect((onCleanup) => {
      if (this.material() !== "chrome") return
      enableMaterialRefraction()
      onCleanup(refractMaterial(this.list().nativeElement))
    })
  }
}

/** One place: its icon in `<ng-template #icon>`, and the filled icon it shows when selected in `<ng-template #activeIcon>`. */
@Component({
  selector: "ww-bottom-nav-item",
  imports: [Badge, NgTemplateOutlet, Rest],
  template: `
    <li [attr.data-active]="selected() ? 'true' : null" class="min-w-0 flex-1">
      <a
        data-slot="bottom-nav-item"
        [href]="href()"
        [attr.aria-current]="selected() ? 'page' : null"
        [attr.aria-label]="ariaLabel() ?? newsLabel()"
        [class]="classes()"
        [wwRest]="rest"
      >
        <span aria-hidden="true" [attr.data-active]="selected() ? 'true' : null" [class]="iconClasses">
          @if (activeIcon(); as filled) {
            <!-- Both icons stay mounted in one cell and cross-fade, so the outline leaves as the fill arrives instead of
                 swapping in one frame (DESIGN.md 11, text and marks change in place). -->
            <span data-slot="bottom-nav-icons" [class]="iconsClasses">
              <span class="inline-flex" [class.opacity-0]="selected()"><ng-container [ngTemplateOutlet]="icon()" /></span>
              <span class="inline-flex" [class.opacity-0]="!selected()"><ng-container [ngTemplateOutlet]="filled" /></span>
            </span>
          } @else {
            <ng-container [ngTemplateOutlet]="icon()" />
          }
          @if (shown()) {<span wwBadge aria-hidden="true" variant="destructive" [class]="badgeClasses">{{ shown() }}</span>}
          @if (dotted()) {<span wwBadge dot variant="destructive" data-slot="bottom-nav-dot" [class]="dotClasses"></span>}
        </span>
        <span data-slot="bottom-nav-label" [class]="labelClasses()">{{ label() }}</span>
      </a>
    </li>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BottomNavItem extends Part {
  readonly href = input.required<string>()
  /** The place it goes to, in a word or two. It is the item's name. */
  readonly label = input.required<string>()
  /** The current place, when the BottomNav has no value. */
  readonly active = input(false, { transform: booleanAttribute })
  /** How many things are new. */
  readonly count = input<number | undefined, unknown>(undefined, { transform: (value) => (value === undefined ? undefined : numberAttribute(value)) })
  /** Something is new, without a number. A count above zero wins over the dot. */
  readonly dot = input(false, { transform: booleanAttribute })
  readonly ariaLabel = input<string | null>(null, { alias: "aria-label" })
  /** The icon of an item that is not selected. */
  readonly icon = contentChild.required("icon", { read: TemplateRef, descendants: false })
  /** The filled icon of the selected item. Both stay mounted and cross-fade. */
  readonly activeIcon = contentChild("activeIcon", { read: TemplateRef, descendants: false })

  private readonly nav = inject(BottomNav)
  protected readonly selected = computed(() => (this.nav.value() === undefined ? this.active() : this.nav.value() === this.href()))
  protected readonly shown = computed(() => Math.max(this.count() ?? 0, 0))
  protected readonly dotted = computed(() => this.dot() && !this.shown())
  protected readonly newsLabel = computed(() => (this.shown() ? this.nav.countLabel()(this.label(), this.shown()) : this.dotted() ? this.nav.dotLabel()(this.label()) : null))
  protected readonly classes = computed(() => cn(bottomNavItemClassName, this.class()))
  protected readonly labelClasses = computed(() => cn(bottomNavLabelClassName, !this.nav.showLabels() && "sr-only"))
  protected readonly iconClasses = bottomNavIconClassName
  protected readonly iconsClasses = bottomNavIconsClassName
  protected readonly badgeClasses = bottomNavBadgeClassName
  protected readonly dotClasses = bottomNavDotClassName
}
