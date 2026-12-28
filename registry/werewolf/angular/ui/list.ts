import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, Directive, ElementRef, TemplateRef, booleanAttribute, computed, contentChild, effect, inject, input, model, signal, viewChild } from "@angular/core"
import { outputFromObservable } from "@angular/core/rxjs-interop"
import IconChevronRight from "@tabler/icons-angular/icons/IconChevronRight"
import { Subject } from "rxjs"

import { Collection } from "@/registry/werewolf/angular/lib/collection"
import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { Icon, type ItemIcon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Part, Rest, StyledPart } from "@/registry/werewolf/angular/lib/part"
import { Checkbox } from "@/registry/werewolf/angular/ui/checkbox"
import { Separator } from "@/registry/werewolf/angular/ui/separator"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/list.spec.json. A ul of rows: grouped is one Card box with a Separator line between
// rows, cards is one Card box per row with spacing-sm between them. A row is at least size-target-min tall and grows
// with its second line, so it never has a fixed height.
export const listRootClassName = "flex min-w-0 list-none flex-col p-0 font-sans"

export const listVariantClassNames = {
  grouped: "rounded-container border border-transparent bg-background-surface [--ring-offset-color:var(--color-background-surface)] shadow-panel in-data-[slot=sheet-content]:border-border in-data-[slot=dialog-content]:border-border in-data-[slot=alert-dialog-content]:border-border",
  cards: "gap-sm",
} as const

export const listCardRowClassName =
  "rounded-container border border-transparent bg-background-surface [--ring-offset-color:var(--color-background-surface)] shadow-panel in-data-[slot=sheet-content]:border-border in-data-[slot=dialog-content]:border-border in-data-[slot=alert-dialog-content]:border-border"

export const listItemClassName = cn(
  "relative flex w-full min-w-0 min-h-(--size-target-min) items-center gap-md rounded-[inherit] px-lg py-sm text-start font-sans tracking-body",
  "outline-hidden transition-control duration-fast ease-standard",
  "has-[[data-slot=list-supporting]]:py-md",
  "data-selected:surface-picked",
)

export const listItemInteractiveClassName = "cursor-pointer pointer-fine:hover:overlay-hover active:overlay-pressed focus-visible:focus-ring in-data-[variant=grouped]:focus-visible:-outline-offset-(--outline-width-focus-ring) in-data-[variant=grouped]:focus-visible:rounded-[calc(var(--radius-container)-1px)] in-data-[slot=list-swipe-container]:focus-visible:-outline-offset-(--outline-width-focus-ring)"

export const listLeadingClassName = "flex shrink-0 items-center text-icon-secondary in-data-disabled:text-icon-disabled"

export const listMainClassName = "flex min-w-0 flex-1 flex-col"

export const listTitleClassName = "truncate text-sm font-medium text-text-primary in-data-disabled:text-text-disabled"

export const listSupportingClassName = "truncate text-xs text-text-secondary in-data-disabled:text-text-disabled"

export const listTrailingClassName = "flex shrink-0 items-center gap-sm text-sm text-text-secondary in-data-disabled:text-text-disabled"

export const listChevronClassName = "shrink-0 text-icon-secondary in-data-disabled:text-icon-disabled rtl:-scale-x-100"

// A covered action bleeds through the edges of its row. Each side stays unpainted until the row has slid off it, then
// stays painted through the slide back. Opacity, not visibility, so that the actions stay focusable.
export const listSwipeActionsClassName =
  "absolute inset-y-0 flex items-stretch opacity-0 transition-[opacity] duration-0 delay-(--duration-fast) motion-reduce:delay-0"
export const listSwipeStartActionsClassName =
  "start-0 ltr:in-data-[swipe-exposed=left]:opacity-100 ltr:in-data-[swipe-exposed=left]:delay-0 rtl:in-data-[swipe-exposed=right]:opacity-100 rtl:in-data-[swipe-exposed=right]:delay-0"
export const listSwipeEndActionsClassName =
  "end-0 ltr:in-data-[swipe-exposed=right]:opacity-100 ltr:in-data-[swipe-exposed=right]:delay-0 rtl:in-data-[swipe-exposed=left]:opacity-100 rtl:in-data-[swipe-exposed=left]:delay-0"
export const listSwipeActionClassName =
  "flex min-w-(--size-target-min) flex-col items-center justify-center gap-2xs px-md text-xs font-medium outline-hidden focus-visible:focus-ring in-data-[slot=list-swipe-container]:focus-visible:-outline-offset-(--outline-width-focus-ring)"

export const listSwipeActionToneClassNames = { default: "bg-accent text-text-on-accent", danger: "bg-danger text-text-on-danger" } as const

export const LIST_SWIPE_ACTION_WIDTH = 76

export type ListVariant = keyof typeof listVariantClassNames

/** `<ul wwList label="Customers"><ww-list-item title="Acme Inc" supporting="Hanoi" href="/acme" chevron />…</ul>` */
@Directive({ selector: "ul[wwList]", host: { "data-slot": "list", "[attr.data-variant]": "variant()", "[attr.aria-label]": "label()" } })
export class List extends StyledPart {
  /** Names the list for screen readers: "Customers". */
  readonly label = input.required<string>()
  /** grouped: one Card with a divider between rows. cards: one Card per row. */
  readonly variant = input<ListVariant>("grouped")
  /** Every row shows a checkbox named by its title. */
  readonly selectionMode = input(false, { transform: booleanAttribute })
  readonly collection = new Collection<ListItem>()
  protected readonly base = () => [listRootClassName, listVariantClassNames[this.variant()]]
}

/** One action a swipe on a row uncovers. */
export type ListSwipeAction = {
  label: string
  /** A Tabler icon such as IconTrash, or a template. */
  icon?: ItemIcon
  tone?: "default" | "danger"
  onPress: () => void
}

/** The part of a row that slides to uncover its actions. */
@Component({
  selector: "ww-list-swipe-row",
  imports: [Icon, NgTemplateOutlet],
  template: `
    <ng-template #actions let-list>
      @for (action of list; track action.label) {
        <button type="button" data-slot="list-swipe-action" [attr.data-tone]="action.tone ?? 'default'" [class]="actionClasses(action)" (click)="press(action)"
          >@if (isTemplate(action.icon)) {<ng-container [ngTemplateOutlet]="action.icon" />} @else if (action.icon) {<svg [wwIcon]="action.icon"></svg>}<span>{{ action.label }}</span></button
        >
      }
    </ng-template>
    <div data-slot="list-swipe-container" [attr.data-swipe-exposed]="offset() > 0 ? 'left' : offset() < 0 ? 'right' : null" class="relative overflow-hidden rounded-[inherit]">
      @if (leadingActions().length) {
        <div #lead data-slot="list-leading-actions" [class]="startActionsClasses" (focusin)="openLead($event)" (focusout)="blurred($event)">
          <ng-container [ngTemplateOutlet]="actions" [ngTemplateOutletContext]="{ $implicit: leadingActions() }" />
        </div>
      }
      @if (trailingActions().length) {
        <div #trail data-slot="list-trailing-actions" [class]="endActionsClasses" (focusin)="openTrail($event)" (focusout)="blurred($event)">
          <ng-container [ngTemplateOutlet]="actions" [ngTemplateOutletContext]="{ $implicit: trailingActions() }" />
        </div>
      }
      <div
        #foreground
        data-slot="list-swipe-foreground"
        [style.transform]="offset() ? 'translate3d(' + offset() + 'px, 0, 0)' : null"
        [class]="foregroundClasses()"
        (pointerdown)="down($event)"
        (pointermove)="move($event)"
        (pointerup)="finish($event)"
        (pointercancel)="finish($event)"
      ><ng-content /></div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class ListSwipeRow {
  /** Swipe actions revealed by dragging toward the end. */
  readonly leadingActions = input<readonly ListSwipeAction[], readonly ListSwipeAction[] | undefined>([], { transform: (list) => list ?? [] })
  /** Swipe actions revealed by dragging toward the start. */
  readonly trailingActions = input<readonly ListSwipeAction[], readonly ListSwipeAction[] | undefined>([], { transform: (list) => list ?? [] })
  readonly disabled = input(false)

  private readonly lead = viewChild<ElementRef<HTMLElement>>("lead")
  private readonly foreground = viewChild<ElementRef<HTMLElement>>("foreground")
  private readonly trail = viewChild<ElementRef<HTMLElement>>("trail")
  protected readonly offset = signal(0)
  private readonly dragging = signal(false)
  protected readonly isTemplate = isTemplate
  protected readonly startActionsClasses = cn(listSwipeActionsClassName, listSwipeStartActionsClassName)
  protected readonly endActionsClasses = cn(listSwipeActionsClassName, listSwipeEndActionsClassName)
  private suppressClick = false
  private drag: { id: number; startX: number; startY: number; origin: number; locked: boolean } | null = null
  protected readonly foregroundClasses = computed(() =>
    cn("relative rounded-[inherit] bg-background-surface touch-pan-y", !this.dragging() && "transition-transform duration-fast ease-standard motion-reduce:transition-none"),
  )

  constructor() {
    // Ahead of the row's own click, so a press that only closes the row never reaches it.
    effect((onCleanup) => {
      const row = this.foreground()!.nativeElement
      const clicked = (event: Event) => this.clicked(event)
      row.addEventListener("click", clicked, true)
      onCleanup(() => row.removeEventListener("click", clicked, true))
    })
  }

  protected actionClasses(action: ListSwipeAction) {
    return cn(listSwipeActionClassName, listSwipeActionToneClassNames[action.tone ?? "default"])
  }
  private width(list: readonly ListSwipeAction[], panel: ElementRef<HTMLElement> | undefined) {
    return list.length ? panel?.nativeElement.offsetWidth || list.length * LIST_SWIPE_ACTION_WIDTH : 0
  }
  private leadWidth() {
    return this.width(this.leadingActions(), this.lead())
  }
  private trailWidth() {
    return this.width(this.trailingActions(), this.trail())
  }

  // The offset is where the row is on screen. Right to left the leading actions lie on the right.
  private isRtl(event: Event) {
    return getComputedStyle(event.currentTarget as Element).direction === "rtl"
  }
  private range(event: Event) {
    return this.isRtl(event) ? { min: -this.leadWidth(), max: this.trailWidth() } : { min: -this.trailWidth(), max: this.leadWidth() }
  }
  protected openLead(event: Event) {
    this.offset.set(this.isRtl(event) ? -this.leadWidth() : this.leadWidth())
  }
  protected openTrail(event: Event) {
    this.offset.set(this.isRtl(event) ? this.trailWidth() : -this.trailWidth())
  }

  protected down(event: PointerEvent) {
    // A touch swipe ends with no click, so a new press starts clean instead of losing its own.
    this.suppressClick = false
    if (this.disabled() || event.button !== 0 || !event.isPrimary) return
    this.drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, origin: this.offset(), locked: false }
  }

  protected move(event: PointerEvent) {
    const drag = this.drag
    if (!drag || drag.id !== event.pointerId) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    const { min, max } = this.range(event)
    if (!drag.locked) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
      const sideways = Math.abs(dx) > Math.abs(dy) && ((dx > 0 && (max > 0 || drag.origin < 0)) || (dx < 0 && (min < 0 || drag.origin > 0)))
      if (!sideways) {
        this.drag = null
        return
      }
      drag.locked = true
      this.suppressClick = true
      ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
      this.dragging.set(true)
    }
    this.offset.set(Math.max(min, Math.min(max, drag.origin + dx)))
  }

  protected finish(event: PointerEvent) {
    const drag = this.drag
    if (!drag || drag.id !== event.pointerId) return
    this.drag = null
    if (!drag.locked) return
    this.dragging.set(false)
    // Past 45% of the actions' width the row opens all the way; short of it, it closes.
    const [offset, { min, max }] = [this.offset(), this.range(event)]
    this.offset.set(event.type === "pointercancel" ? 0 : max > 0 && offset > max * 0.45 ? max : min < 0 && offset < min * 0.45 ? min : 0)
  }

  // The click that ends a drag, or a press on an open row, closes the row instead of pressing it.
  private clicked(event: Event) {
    if (!this.suppressClick && this.offset() === 0) return
    if (!this.suppressClick) this.offset.set(0)
    this.suppressClick = false
    event.preventDefault()
    event.stopPropagation()
  }

  protected blurred(event: FocusEvent) {
    if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) this.offset.set(0)
  }

  protected press(action: ListSwipeAction) {
    this.offset.set(0)
    action.onPress()
  }
}

/**
 * One row. With href it is a link, with `(press)` a button, and in a List with selectionMode it carries a checkbox. Inside
 * a List it draws its own `<li>`; in a grouped list a Separator draws the line above every row but the first.
 */
@Component({
  selector: "ww-list-item",
  imports: [Checkbox, Icon, ListSwipeRow, NgTemplateOutlet, Rest, Separator],
  template: `
    <ng-template #text let-content>@if (isTemplate(content)) {<ng-container [ngTemplateOutlet]="content" />} @else {{{ content }}}</ng-template>
    <ng-template #content>
      @if (selectionMode()) {
        <!-- The box reports its own press, so the row must not toggle a second time. -->
        <ww-checkbox [checked]="selected()" (checkedChange)="selected.set($event)" [disabled]="disabled()" [aria-labelledby]="titleId" (click)="$event.stopPropagation()" />
      }
      @if (leading(); as leading) {<span data-slot="list-leading" [class]="leadingClasses"><ng-container [ngTemplateOutlet]="leading" /></span>}
      <span data-slot="list-main" [class]="mainClasses">
        <span [id]="titleId" data-slot="list-title" [class]="titleClasses"><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: titleTemplate() ?? title() }" /></span>
        @if (supportingTemplate() ?? supporting(); as line) {<span data-slot="list-supporting" [class]="supportingClasses"><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: line }" /></span>}
      </span>
      @if (trailingTemplate() ?? trailing(); as end) {<span data-slot="list-trailing" [class]="trailingClasses"><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: end }" /></span>}
      @if (chevron() && !selectionMode()) {<svg [wwIcon]="IconChevronRight" data-slot="list-chevron" aria-hidden="true" size="16" [class]="chevronClasses"></svg>}
    </ng-template>
    <ng-template #item>
      @switch (kind()) {
        @case ("select") {
          <div data-slot="list-item" [attr.data-selected]="selected() ? '' : null" [attr.data-disabled]="disabled() ? '' : null" [class]="classes()" [wwRest]="rest" (click)="toggle()"><ng-container [ngTemplateOutlet]="content" /></div>
        }
        @case ("link") {
          <a data-slot="list-item" [attr.data-selected]="selected() ? '' : null" [attr.aria-current]="selected() ? 'true' : null" [class]="classes()" [wwRest]="rest" [attr.href]="href()"><ng-container [ngTemplateOutlet]="content" /></a>
        }
        @case ("button") {
          <button data-slot="list-item" type="button" [disabled]="disabled()" [attr.data-selected]="selected() ? '' : null" [attr.data-disabled]="disabled() ? '' : null" [attr.aria-current]="selected() ? 'true' : null" [class]="classes()" [wwRest]="rest" (click)="presses.next($event)"><ng-container [ngTemplateOutlet]="content" /></button>
        }
        @default {
          <div data-slot="list-item" [attr.data-selected]="selected() ? '' : null" [attr.data-disabled]="disabled() ? '' : null" [attr.aria-disabled]="disabled() || null" [attr.aria-current]="selected() ? 'true' : null" [class]="classes()" [wwRest]="rest"><ng-container [ngTemplateOutlet]="content" /></div>
        }
      }
    </ng-template>
    <ng-template #row>
      @if (swipes()) {
        <ww-list-swipe-row [leadingActions]="leadingActions()" [trailingActions]="trailingActions()" [disabled]="disabled()"><ng-container [ngTemplateOutlet]="item" /></ww-list-swipe-row>
      } @else {
        <ng-container [ngTemplateOutlet]="item" />
      }
    </ng-template>
    @if (list) {
      <li data-slot="list-row" [class]="rowClasses()">
        @if (list.variant() === "grouped" && !first()) {<ww-separator />}
        <ng-container [ngTemplateOutlet]="row" />
      </li>
    } @else {
      <ng-container [ngTemplateOutlet]="row" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListItem extends Part {
  /** The main text: "Acme Inc". */
  readonly title = input<Content>()
  /** A second line under the title. */
  readonly supporting = input<Content>()
  /** Content at the end: a figure, a Badge. */
  readonly trailing = input<Content>()
  /** With it the row is a link. */
  readonly href = input<string>()
  /** In selection mode the checkbox is on: bind it with [(selected)]. Otherwise the row is the current one. */
  readonly selected = model(false)
  readonly disabled = input(false, { transform: booleanAttribute })
  /** Shows the chevron at the end, for a row that opens something. */
  readonly chevron = input(false, { transform: booleanAttribute })
  /** Swipe actions revealed by dragging toward the end. */
  readonly leadingActions = input<readonly ListSwipeAction[]>()
  /** Swipe actions revealed by dragging toward the start. */
  readonly trailingActions = input<readonly ListSwipeAction[]>()
  /** An icon, an Avatar or another mark at the start. */
  readonly leading = contentChild("leading", { read: TemplateRef, descendants: false })
  /** The main text: "Acme Inc". */
  readonly titleTemplate = contentChild("title", { read: TemplateRef, descendants: false })
  /** A second line under the title. */
  readonly supportingTemplate = contentChild("supporting", { read: TemplateRef, descendants: false })
  /** Content at the end: a figure, a Badge. */
  readonly trailingTemplate = contentChild("trailing", { read: TemplateRef, descendants: false })
  protected readonly presses = new Subject<MouseEvent>()
  /** The row was pressed. With a listener, and no href, the row is a button. */
  readonly press = outputFromObservable(this.presses)

  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  protected readonly list = inject(List, { optional: true })
  protected readonly titleId = useId("list-title")
  protected readonly selectionMode = computed(() => this.list?.selectionMode() ?? false)
  protected readonly swipes = computed(() => !this.selectionMode() && Boolean(this.leadingActions()?.length || this.trailingActions()?.length))
  // The first and last row follow the box's corners. Each row sits in its own <ww-list-item>, so CSS can't tell which it is.
  protected readonly first = computed(() => this.list?.collection.items()[0] === this)
  private readonly last = computed(() => this.list?.collection.items().at(-1) === this)
  protected readonly rowClasses = computed(() =>
    cn(
      "flex min-w-0 flex-col",
      this.list?.variant() === "cards" ? listCardRowClassName : [this.first() && "rounded-t-[calc(var(--radius-container)-1px)]", this.last() && "rounded-b-[calc(var(--radius-container)-1px)]"],
    ),
  )
  protected readonly leadingClasses = listLeadingClassName
  protected readonly mainClasses = listMainClassName
  protected readonly titleClasses = listTitleClassName
  protected readonly supportingClasses = listSupportingClassName
  protected readonly trailingClasses = listTrailingClassName
  protected readonly chevronClasses = listChevronClassName
  protected readonly isTemplate = isTemplate
  protected readonly IconChevronRight = IconChevronRight

  constructor() {
    super()
    this.list?.collection.join(this)
  }

  // A listener is only known once the app's template has bound it, so this is read as the row draws.
  protected kind() {
    if (this.selectionMode()) return "select"
    if (this.href() !== undefined) return this.disabled() ? "static" : "link"
    return this.presses.observed ? "button" : "static"
  }
  protected classes() {
    const interactive = !this.disabled() && this.kind() !== "static"
    return cn(listItemClassName, interactive && listItemInteractiveClassName, this.disabled() && "cursor-not-allowed", this.class())
  }

  protected toggle() {
    if (!this.disabled()) this.selected.update((on) => !on)
  }
}
