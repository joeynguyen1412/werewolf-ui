import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, Injector, afterNextRender, afterRenderEffect, booleanAttribute, computed, inject, input, model, numberAttribute, signal, untracked, viewChild } from "@angular/core"
import { outputFromObservable } from "@angular/core/rxjs-interop"
import { Subject } from "rxjs"
import { cva } from "class-variance-authority"
import IconArrowsUpDown from "@tabler/icons-angular/icons/IconArrowsUpDown"
import IconChevronDown from "@tabler/icons-angular/icons/IconChevronDown"
import IconChevronUp from "@tabler/icons-angular/icons/IconChevronUp"

import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { MarkSwap } from "@/registry/werewolf/angular/lib/mark-swap"
import { Part, Rest, StyledPart, type ClassValue } from "@/registry/werewolf/angular/lib/part"
import { Reveal } from "@/registry/werewolf/angular/lib/reveal"
import { Button } from "@/registry/werewolf/angular/ui/button"
import { Checkbox } from "@/registry/werewolf/angular/ui/checkbox"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/table.spec.json. Rows of data edge to edge: a divider under each row, secondary
// header text, the neutral hover overlay on body rows. No outer border or corners; put it on a surface that has them.
export const tableContainerClassName = "relative w-full overflow-x-auto"

// pending: the next page, sort or filter is still loading. The rows on screen stay (never blanked) and dim to
// opacity-pending with duration-medium; the container is marked aria-busy and a polite status next to it says pendingLabel.
export const tableContainerPendingClassName = "data-pending:[&_tbody]:opacity-pending"

export const tablePendingStatusClassName = "sr-only"

export const tableClassName = "w-full caption-bottom border-collapse font-sans text-sm text-text-primary"

// Header rows don't highlight on hover; the last body row needs no divider under it.
export const tableHeaderClassName = "[&_tr]:hover:bg-none"

// The body fades to and from its pending dim (Table pending), with no fade under reduced motion.
export const tableBodyClassName = "[&_tr:last-child]:border-b-0 transition-opacity duration-medium ease-standard motion-reduce:transition-none"

export const tableFooterClassName = "border-t border-border bg-background-sunken font-medium [&_tr]:border-b-0 [&_tr]:hover:bg-none"

// Not transition-colors: a row can hold controls, and it would fade their focus ring in from the text color. A
// selected row takes the muted accent, with its own strong text color: set by the selected prop, or by a checked
// TableRowSelect inside it. A row that is a ContextMenuTrigger keeps the hover tint while its menu is open, so the
// row the menu acts on stays marked, and draws its focus ring inside its own edges, where the scroll container can't
// clip it, with no gap band around it.
export const tableRowClassName = [
  "border-b border-border transition-control duration-fast ease-standard hover:overlay-hover aria-expanded:overlay-hover",
  "focus-visible:[outline-offset:calc(-1*var(--outline-width-focus-ring))] focus-visible:[--werewolf-focus-gap:0_0_transparent]",
  "data-selected:bg-accent-muted data-selected:text-text-on-muted",
  "has-[[data-slot=table-row-select][aria-checked=true]]:bg-accent-muted has-[[data-slot=table-row-select][aria-checked=true]]:text-text-on-muted",
].join(" ")

export const tableCaptionClassName = "mt-md text-sm text-text-secondary"

// Numbers end-aligned in mono with tabular figures, so digits line up down a column. fit shrinks a column to its
// content: a checkbox, a row's actions.
export const tableCellCva = cva("align-middle", {
  variants: {
    align: {
      start: "text-start",
      center: "text-center",
      end: "text-end",
    },
    numeric: {
      true: "font-mono text-end tabular-nums",
      false: "",
    },
    fit: {
      true: "w-px whitespace-nowrap",
      false: "",
    },
  },
  defaultVariants: {
    align: "start",
    numeric: false,
    fit: false,
  },
})

export const tableHeadClassName = "h-element-md px-md text-sm font-medium whitespace-nowrap text-text-secondary"

export const tableDataClassName = "px-md py-sm"

export const tableHeadVariants = (...args: Parameters<typeof tableCellCva>) => cn(tableCellCva(...args), tableHeadClassName)

export const tableCellVariants = (...args: Parameters<typeof tableCellCva>) => cn(tableCellCva(...args), tableDataClassName)

// A sortable header is a button with the header's text and a caret, pulled into the cell's padding so the label
// stays where it was. Hover shows primary text; the 24px hit area keeps it a target.
export const tableSortButtonClassName = [
  "relative -mx-xs inline-flex items-center gap-xs rounded-inner px-xs",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-[color] duration-fast ease-standard",
  "outline-hidden hover:text-text-primary focus-visible:focus-ring",
  "[&_svg]:shrink-0 [&_svg]:text-icon-secondary",
].join(" ")

// The bars above and below a table: search, filters and actions on top; the count and Pagination under it.
export const tableToolbarClassName = "flex flex-wrap items-center gap-sm"

export const tableActionsClassName = "ms-auto flex flex-wrap items-center gap-sm"

// One full-width row when there is nothing to show.
export const tableEmptyClassName = "px-md py-2xl text-center text-sm text-text-secondary"

export const SORT_ICONS = { ascending: IconChevronUp, descending: IconChevronDown, none: IconArrowsUpDown } as const

export type SortDirection = "ascending" | "descending" | "none"

// Token bindings mirror the selection parts of components/table.spec.json. Picking rows of a Table: TableSelection
// holds the picked values, each TableRowSelect registers its row's value and label, TableSelectAll follows them, and
// TableSelectionBar counts and names them.
export const tableSelectionClassName = "flex w-full flex-col gap-md"

// A page surface like Card: border, no shadow. One step less padding top and bottom (DESIGN.md 15, rule 7).
export const tableSelectionBarClassName =
  "flex flex-wrap items-center gap-md rounded-container border border-border bg-background-surface [--ring-offset-color:var(--color-background-surface)] px-lg py-md font-sans shadow-panel"

// The count and names keep at least 16rem; on a narrow screen the buttons wrap under them instead of squeezing them.
export const tableSelectionSummaryClassName = "flex min-w-0 grow basis-64 flex-col gap-xs"

export const tableSelectionCountClassName = "text-sm font-medium text-text-primary"

// The names stay on one line: the list truncates, the count after it never does.
export const tableSelectionNamesClassName = "flex min-w-0 gap-xs text-sm text-text-secondary"

export const tableSelectionActionsClassName = "ms-auto flex flex-wrap items-center gap-sm"

export const tableSelectionCountText = (picked: number, total: number) =>
  `${picked} of ${total} ${total === 1 ? "row" : "rows"} selected`

// The bar opens its own space beside the table: above it when it stands first, below it otherwise. It sits in a tag of
// its own, so to CSS it is always a first child, and the component finds out where it stands.
export const tableSelectionRevealClassNames = { first: "-mb-md *:pb-md", after: "-mt-md *:pt-md" } as const

/**
 * A table of data in a box that scrolls sideways:
 * `<ww-table aria-label="Members"><thead wwTableHeader><tr wwTableRow><th wwTableHead>Name</th></tr></thead><tbody wwTableBody>…</tbody></ww-table>`.
 * Attributes go on the <table>, not on the scrolling box around it.
 */
@Component({
  selector: "ww-table",
  imports: [Rest],
  template: `
    <!-- Next to the table, not inside it, because some screen readers hold back what changes inside an aria-busy region.
         Always there, empty until pending, so screen readers are already listening when the label arrives. -->
    <span data-slot="table-pending-status" role="status" aria-live="polite" [class]="statusClasses">{{ pending() ? pendingLabel() : "" }}</span>
    <div data-slot="table-container" [attr.data-pending]="pending() || null" [attr.aria-busy]="pending() || null" [class]="containerClasses">
      <table data-slot="table" [class]="classes()" [wwRest]="rest"><ng-content /></table>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Table extends Part {
  /** The next page, sort or filter is still loading: the rows dim and the table is marked busy instead of going blank. */
  readonly pending = input(false, { transform: booleanAttribute })
  readonly pendingLabel = input("Loading")

  protected readonly classes = computed(() => cn(tableClassName, this.class()))
  protected readonly containerClasses = cn(tableContainerClassName, tableContainerPendingClassName)
  protected readonly statusClasses = tablePendingStatusClassName
}

@Directive({ selector: "thead[wwTableHeader]", host: { "data-slot": "table-header" } })
export class TableHeader extends StyledPart {
  protected readonly base = tableHeaderClassName
}

@Directive({ selector: "tbody[wwTableBody]", host: { "data-slot": "table-body" } })
export class TableBody extends StyledPart {
  protected readonly base = tableBodyClassName
}

@Directive({ selector: "tfoot[wwTableFooter]", host: { "data-slot": "table-footer" } })
export class TableFooter extends StyledPart {
  protected readonly base = tableFooterClassName
}

@Directive({ selector: "caption[wwTableCaption]", host: { "data-slot": "table-caption" } })
export class TableCaption extends StyledPart {
  protected readonly base = tableCaptionClassName
}

@Directive({ selector: "tr[wwTableRow]", host: { "data-slot": "table-row", "[attr.data-selected]": "selected() ? '' : null" } })
export class TableRow extends StyledPart {
  /** Picked with the row's Checkbox: the muted accent fill. The Checkbox says so to screen readers. */
  readonly selected = input(false, { transform: booleanAttribute })
  protected readonly base = tableRowClassName
}

/** How a cell is laid out, the same in a header and under it. */
@Directive()
abstract class TableCellPart extends StyledPart {
  readonly align = input<"start" | "center" | "end">()
  /** Figures: at the end of the cell, all digits as wide as each other. */
  readonly numeric = input(false, { transform: booleanAttribute })
  /** As narrow as what is in it: a Checkbox, a row's menu. */
  readonly fit = input(false, { transform: booleanAttribute })
}

/**
 * A column header, which screen readers read with each cell of the column. With a (sort) listener it is a button that sorts,
 * and `sortDirection` says how the column is sorted now.
 */
@Component({
  selector: "th[wwTableHead]",
  imports: [Icon, MarkSwap, NgTemplateOutlet],
  template: `
    <ng-template #content><ng-content /></ng-template>
    @if (sorts.observed) {
      <button type="button" data-slot="table-sort" [class]="sortClasses" (click)="sorts.next()">
        <ng-container [ngTemplateOutlet]="content" />
        <span [wwMarkSwap]="sortDirection() ?? 'none'"><ng-template let-mark><svg [wwIcon]="icons[$any(mark)]" size="16" aria-hidden="true"></svg></ng-template></span>
      </button>
    } @else {
      <ng-container [ngTemplateOutlet]="content" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-slot": "table-head", scope: "col", "[attr.aria-sort]": "sortDirection() && sortDirection() !== 'none' ? sortDirection() : null" },
})
export class TableHead extends TableCellPart {
  /** How the column is sorted. Sets aria-sort and picks the caret. */
  readonly sortDirection = input<SortDirection>()
  protected readonly sorts = new Subject<void>()
  /** The header was pressed, to sort by its column. */
  readonly sort = outputFromObservable(this.sorts)

  protected readonly base = () => tableHeadVariants({ align: this.align(), numeric: this.numeric(), fit: this.fit() })
  protected readonly sortClasses = tableSortButtonClassName
  protected readonly icons: Record<string, (typeof SORT_ICONS)[SortDirection]> = SORT_ICONS
}

@Directive({ selector: "td[wwTableCell]", host: { "data-slot": "table-cell" } })
export class TableCell extends TableCellPart {
  protected readonly base = () => tableCellVariants({ align: this.align(), numeric: this.numeric(), fit: this.fit() })
}

/** Goes in the table's body in place of the rows: `<tr wwTableEmpty colspan="3">No members match your search.</tr>`. */
@Component({
  selector: "tr[wwTableEmpty]",
  template: `<td [attr.colspan]="colspan()" [class]="classes()"><ng-content /></td>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-slot": "table-empty", "[attr.colspan]": "null", "[class]": "''" },
})
export class TableEmpty {
  /** How many columns the table has, so the row spans them all. */
  readonly colspan = input.required({ transform: numberAttribute })
  readonly class = input<ClassValue>()
  protected readonly classes = computed(() => cn(tableEmptyClassName, this.class()))
}

@Directive({ selector: "[wwTableToolbar]", host: { "data-slot": "table-toolbar" } })
export class TableToolbar extends StyledPart {
  protected readonly base = tableToolbarClassName
}

@Directive({ selector: "[wwTableActions]", host: { "data-slot": "table-actions" } })
export class TableActions extends StyledPart {
  protected readonly base = tableActionsClassName
}

/** Around a table whose rows can be picked: `<div wwTableSelection [(value)]="picked">`. The value holds the ids of the picked rows. */
@Component({
  selector: "[wwTableSelection]",
  template: `
    <ng-content />
    <!-- Persistent, so a count that changes is read out; a region that mounts with its text often is not. -->
    <p role="status" class="sr-only">{{ value().length && rows().size ? countText() : "" }}</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-slot": "table-selection" },
})
export class TableSelection extends StyledPart {
  /** Values of the picked rows: bind them with [(value)], or pass them with onValueChange. */
  readonly value = model<string[]>([])

  protected readonly base = tableSelectionClassName
  private readonly entries = signal<readonly { readonly value: string; readonly label: string }[]>([])
  /** The rows on screen, in the order they came: value -> label. They join once mounted, so the server draws no bar. */
  readonly rows = computed<ReadonlyMap<string, string>>(() => new Map(this.entries().map((row) => [row.value, row.label])))
  readonly countText = computed(() => tableSelectionCountText(this.value().length, this.rows().size))
  readonly allPicked = computed(() => [...this.rows().keys()].every((value) => this.value().includes(value)))
  /** The box that picks all, which the bar's Clear selection hands focus back to. */
  selectAll: TableSelectAll | null = null

  add(row: { readonly value: string; readonly label: string }) {
    this.entries.update((rows) => [...rows, row])
    return () => this.entries.update((rows) => rows.filter((other) => other !== row))
  }
  pickAll() {
    this.value.update((value) => [...value, ...[...this.rows().keys()].filter((row) => !value.includes(row))])
  }
}

/** The checkbox in the header that picks every row on screen, or clears them. */
@Component({
  selector: "ww-table-select-all",
  imports: [Checkbox],
  template: `<ww-checkbox
    #box
    data-slot="table-select-all"
    [aria-label]="ariaLabel()"
    [checked]="all()"
    [indeterminate]="!all() && picked() > 0"
    [disabled]="disabled() || !selection.rows().size"
    [class]="class()"
    (checkedChange)="toggle()"
  />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class TableSelectAll {
  readonly ariaLabel = input("Select all rows", { alias: "aria-label" })
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly class = input<ClassValue>()

  private readonly box = viewChild.required<Checkbox>("box")
  protected readonly selection = inject(TableSelection)
  protected readonly picked = computed(() => [...this.selection.rows().keys()].filter((row) => this.selection.value().includes(row)).length)
  protected readonly all = computed(() => this.picked() > 0 && this.picked() === this.selection.rows().size)

  constructor() {
    this.selection.selectAll = this
    inject(DestroyRef).onDestroy(() => {
      if (this.selection.selectAll === this) this.selection.selectAll = null
    })
  }

  focus() {
    this.box().focus()
  }
  /** With some rows picked it picks the rest. */
  protected toggle() {
    const { selection } = this
    if (this.all()) selection.value.update((value) => value.filter((row) => !selection.rows().has(row)))
    else selection.pickAll()
  }
}

/** The checkbox of a row. Its row takes the muted accent by itself. */
@Component({
  selector: "ww-table-row-select",
  imports: [Checkbox],
  template: `<ww-checkbox
    data-slot="table-row-select"
    [aria-label]="ariaLabel() ?? 'Select ' + label()"
    [checked]="picked()"
    [disabled]="disabled()"
    [class]="class()"
    (checkedChange)="toggle($event)"
  />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class TableRowSelect {
  /** The row's id; it is what TableSelection's value holds. */
  readonly value = input.required<string>()
  /** The row's name, shown in TableSelectionBar. Also names the checkbox: "Select <label>". */
  readonly label = input.required<string>()
  readonly ariaLabel = input<string | null>(null, { alias: "aria-label" })
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly class = input<ClassValue>()

  private readonly selection = inject(TableSelection)
  protected readonly picked = computed(() => this.selection.value().includes(this.value()))

  constructor() {
    afterRenderEffect((onCleanup) => {
      const row = { value: this.value(), label: this.label() }
      onCleanup(untracked(() => this.selection.add(row)))
    })
  }

  protected toggle(on: boolean) {
    const value = this.value()
    this.selection.value.update((picked) => (on ? [...picked, value] : picked.filter((other) => other !== value)))
  }
}

/**
 * Shows only while a row is picked: the count, the names in the order they were picked, then Select all, your own actions and
 * Clear selection.
 */
@Component({
  selector: "ww-table-selection-bar",
  imports: [Button, Reveal],
  template: `
    @if (selection.rows().size) {
      <ww-reveal [open]="selection.value().length > 0" [class]="revealClasses()">
        <div data-slot="table-selection-bar" [class]="classes()">
          <div [class]="summaryClasses">
            <p [class]="countClasses">{{ selection.countText() }}</p>
            <p data-slot="table-selection-names" [class]="namesClasses">
              <span data-slot="table-selection-list" class="truncate">{{ shown().join(", ") }}</span>
              @if (more() > 0) {<span data-slot="table-selection-more" class="shrink-0">+{{ more() }}<span class="sr-only"> more</span></span>}
            </p>
          </div>
          <div [class]="actionsClasses">
            @if (!selection.allPicked()) {<button wwButton variant="ghost" size="sm" (click)="selectAll()">Select all</button>}
            <ng-content />
            <button #clearButton wwButton variant="ghost" size="sm" (click)="clear()">Clear selection</button>
          </div>
        </div>
      </ww-reveal>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class TableSelectionBar {
  /** How many names show before the rest becomes "+N". */
  readonly max = input(3, { transform: numberAttribute })
  readonly class = input<ClassValue>()

  protected readonly selection = inject(TableSelection)
  private readonly injector = inject(Injector)
  private readonly clearButton = viewChild("clearButton", { read: ElementRef<HTMLElement> })
  private readonly names = computed(() => this.selection.value().flatMap((value) => this.selection.rows().get(value) ?? []))
  protected readonly shown = computed(() => this.names().slice(0, this.max()))
  protected readonly more = computed(() => this.selection.value().length - this.shown().length)
  private readonly first = signal(true)
  protected readonly revealClasses = computed(() => tableSelectionRevealClassNames[this.first() ? "first" : "after"])
  protected readonly classes = computed(() => cn(tableSelectionBarClassName, this.class()))
  protected readonly summaryClasses = tableSelectionSummaryClassName
  protected readonly countClasses = tableSelectionCountClassName
  protected readonly namesClasses = tableSelectionNamesClassName
  protected readonly actionsClasses = tableSelectionActionsClassName

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
    afterNextRender(() => this.first.set(!element.previousElementSibling))
  }

  // Focus moves before the button it pressed goes away.
  protected selectAll() {
    this.selection.pickAll()
    afterNextRender(() => this.clearButton()?.nativeElement.focus(), { injector: this.injector })
  }
  protected clear() {
    this.selection.value.set([])
    this.selection.selectAll?.focus()
  }
}
