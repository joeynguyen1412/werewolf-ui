import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, Injector, TemplateRef, ViewContainerRef, afterNextRender, afterRenderEffect, booleanAttribute, computed, contentChild, effect, inject, input, model, output, signal, untracked, viewChild, type AfterContentChecked } from "@angular/core"
import type { VariantProps } from "class-variance-authority"

import { setFieldValue, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { Collection } from "@/registry/werewolf/angular/lib/collection"
import { ContentWords } from "@/registry/werewolf/angular/lib/content"
import { useId } from "@/registry/werewolf/angular/lib/id"
import type { OverlayEvent } from "@/registry/werewolf/angular/lib/overlay"
import { Part, Rest, StyledPart, listenAfterApp } from "@/registry/werewolf/angular/lib/part"
import { comboboxEmptyClassName, comboboxItemClassName, comboboxListClassName } from "@/registry/werewolf/angular/ui/combobox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Portal } from "@/registry/werewolf/angular/ui/dialog"
import { kbdVariants } from "@/registry/werewolf/angular/ui/kbd"
import { selectLabelClassName, selectSeparatorClassName } from "@/registry/werewolf/angular/ui/select"
import { cn } from "@/registry/werewolf/lib/utils"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldFocusClassName,
} from "@/registry/werewolf/lib/field-surface"

export const commandClassName = "flex w-full flex-col gap-sm rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xs font-sans text-text-primary"

export const commandInputClassName = [
  "h-element-md w-full rounded-element px-md text-input text-text-primary transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
  fieldSurfaceClassName,
  "placeholder:text-text-secondary outline-hidden",
  fieldHoverClassName,
  fieldFocusClassName,
].join(" ")

export const commandItemClassName = cn(comboboxItemClassName, "justify-start [&_svg]:shrink-0 [&_svg]:text-icon-primary data-disabled:[&_svg]:text-icon-disabled")

export const commandShortcutClassName = "ms-auto shrink-0"

export const commandSeparatorClassName = cn(selectSeparatorClassName, "mx-0")

export const commandDialogMotionClassName = "transition-none data-[state=closed]:animate-none"

// A long list mounts only its rows in and near view. Each row sits at its offset over a spacer as tall as the list.
export const commandVirtualRowClassName = "absolute inset-x-0"

export const commandVirtualSeparatorClassName = "py-xs"

/** Above this many matching options the list renders only the rows in and near view. At or below it, every row renders. */
export const COMMAND_VIRTUAL_THRESHOLD = 100

// Estimated row heights in px, replaced once a row is measured: option, group heading, separator line with its spacing.
export const COMMAND_ROW_ESTIMATE = { option: 32, label: 28, separator: 9 } as const

// The list's tallest size (18rem), used as the viewport before the list is measured, on the server and in tests.
export const COMMAND_LIST_VIEWPORT = 288

export type Entry =
  | { kind: "item"; option: Option }
  | { kind: "group"; heading: string; options: Option[] }
  | { kind: "separator" }

export function optionsIn(entries: Entry[]): Option[] {
  return entries.flatMap((entry) => (entry.kind === "item" ? [entry.option] : entry.kind === "group" ? entry.options : []))
}

// What a search is matched on: no letter case and no Latin accents, and đ as d. Marks of other scripts still count.
const fold = (text: string) => text.toLocaleLowerCase().normalize("NFD").replace(/(\p{sc=Latn})[\u0300-\u036f]+/gu, "$1").replace(/đ/g, "d").normalize()

function matches(option: Option, query: string) {
  return [option.text, ...(option.keywords ?? [])].some((text) => fold(text).includes(query))
}

/** The entries that match the search, with separators only between visible entries. */
export function filterEntries(entries: Entry[], search: string): Entry[] {
  const query = fold(search.trim())
  const visible = entries.flatMap((entry): Entry[] => {
    if (entry.kind === "separator") return [entry]
    if (entry.kind === "item") return matches(entry.option, query) ? [entry] : []
    const options = entry.options.filter((option) => matches(option, query))
    return options.length ? [{ ...entry, options }] : []
  })
  return visible.filter((entry, index) => {
    if (entry.kind !== "separator") return true
    return index > 0 && visible[index - 1].kind !== "separator" && visible.slice(index + 1).some((next) => next.kind !== "separator")
  })
}

export function optionId(listId: string, value: string) {
  return `${listId}_${value.split("").map((character) => character.charCodeAt(0).toString(16)).join("_")}`
}

// A grouped row knows its group: the entry index, and the row index of the group's heading.
export type RowGroup = { entry: number; heading: string; labelRow: number }

export type Row =
  | { kind: "option"; key: string; option: Option; posinset: number; group?: RowGroup }
  | { kind: "label"; key: string; group: RowGroup }
  | { kind: "separator"; key: string }

/** The entries as one flat run of rows: a group becomes its heading followed by its options. */
export function rowsOf(entries: Entry[]): Row[] {
  let posinset = 0
  const rows: Row[] = []
  const option = (option: Option, group?: RowGroup) => rows.push({ kind: "option", key: `option ${option.value}`, option, posinset: ++posinset, group })
  entries.forEach((entry, index) => {
    if (entry.kind === "item") option(entry.option)
    else if (entry.kind === "separator") rows.push({ kind: "separator", key: `separator ${index}` })
    else {
      const group = { entry: index, heading: entry.heading, labelRow: rows.length }
      rows.push({ kind: "label", key: `label ${index} ${entry.heading}`, group })
      for (const item of entry.options) option(item, group)
    }
  })
  return rows
}

export type VirtualLayout = { starts: number[]; sizes: number[]; total: number }

/** Where each row starts and how tall it is, plus the full height, from measured and estimated sizes. */
export function virtualLayout(count: number, sizeOf: (index: number) => number): VirtualLayout {
  const starts = new Array<number>(count)
  const sizes = new Array<number>(count)
  let cursor = 0
  for (let index = 0; index < count; index += 1) {
    const size = Math.max(sizeOf(index), 0)
    starts[index] = cursor
    sizes[index] = size
    cursor += size
  }
  return { starts, sizes, total: cursor }
}

/** The first and last row that overlap `offset..offset+viewport`, widened by `overscan` rows on each side. */
export function visibleRange(layout: VirtualLayout, offset: number, viewport: number, overscan = 0): { start: number; end: number } | null {
  const count = layout.starts.length
  if (count === 0) return null
  let low = 0
  let high = count - 1
  while (low < high) {
    const middle = (low + high) >> 1
    if (layout.starts[middle] + layout.sizes[middle] <= offset) low = middle + 1
    else high = middle
  }
  let last = low
  while (last < count - 1 && layout.starts[last + 1] < offset + viewport) last += 1
  return { start: Math.max(low - overscan, 0), end: Math.min(last + overscan, count - 1) }
}

export type Option = { value: string; text: string; keywords?: string[]; disabled: boolean; item: CommandItem }

/** Something that a Command lists: an action, a group of them or a line. */
@Directive()
export abstract class CommandEntry {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  abstract readonly entry: () => Entry
}

/** A heading over some of a Command's items: `<ww-command-group heading="Workspace">`. */
@Directive({ selector: "ww-command-group" })
export class CommandGroup extends CommandEntry {
  readonly heading = input.required<string>()
  readonly items = new Collection<CommandItem>()
  readonly entry = computed((): Entry => ({ kind: "group", heading: this.heading(), options: this.items.items().map((item) => item.option()) }))

  constructor() {
    super()
    commandAround("CommandGroup").parts.join(this)
  }
}

/** A line between a Command's groups, shown only between entries that match the search. */
@Directive({ selector: "ww-command-separator" })
export class CommandSeparator extends CommandEntry {
  readonly entry = (): Entry => ({ kind: "separator" })

  constructor() {
    super()
    commandAround("CommandSeparator").parts.join(this)
  }
}

/**
 * One action of a Command: `<ww-command-item value="create" (select)="create()">Create project</ww-command-item>`.
 * It draws nothing here: the Command lists it and draws its content in the list. An `<ng-template #leadingIcon>` holds an
 * icon at the start, an `<ng-template #shortcut>` your own content at the end.
 */
@Component({
  selector: "ww-command-item",
  template: `<ng-template #label><ng-content select="ng-template" /><ng-content>{{ textValue() }}</ng-content></ng-template>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommandItem extends CommandEntry implements AfterContentChecked {
  readonly value = input.required<string>()
  /** The text the search matches, when the content is not plain text. */
  readonly textValue = input<string>()
  /** More words the search matches. */
  readonly keywords = input<string[]>()
  readonly disabled = input(false, { transform: booleanAttribute })
  /** The keyboard shortcut at the end: "⌘K". The shortcut itself is the app's to handle. */
  readonly shortcut = input<string>()
  /** The action was chosen, by a press or by Enter. */
  readonly select = output<string>()

  readonly label = viewChild.required<TemplateRef<unknown>>("label")
  /** An icon at the start. */
  readonly leadingIcon = contentChild("leadingIcon", { read: TemplateRef, descendants: false })
  /** The keyboard shortcut at the end: "⌘K", or your own content. */
  readonly shortcutTemplate = contentChild("shortcut", { read: TemplateRef, descendants: false })
  private readonly words = new ContentWords(this.label)

  readonly option = computed(
    (): Option => ({ value: this.value(), text: this.textValue() ?? this.words.text(), keywords: this.keywords(), disabled: this.disabled(), item: this }),
  )
  readonly entry = computed((): Entry => ({ kind: "item", option: this.option() }))

  constructor() {
    super()
    const { parts } = commandAround("CommandItem")
    const group = inject(CommandGroup, { optional: true })
    if (group) group.items.join(this)
    else parts.join(this)
  }

  ngAfterContentChecked() {
    if (this.textValue() === undefined) this.words.read()
  }
}

/** A keyboard shortcut in an item's `<ng-template #shortcut>`: `<kbd wwCommandShortcut aria-label="Command N">⌘N</kbd>`. */
@Directive({ selector: "kbd[wwCommandShortcut]", host: { "data-slot": "command-shortcut", "[attr.data-size]": "size()" } })
export class CommandShortcut extends StyledPart {
  readonly size = input<NonNullable<VariantProps<typeof kbdVariants>["size"]>>("sm")
  protected readonly base = () => cn(kbdVariants({ size: this.size() }), commandShortcutClassName)
}

/**
 * A search over a list of actions:
 * `<ww-command label="Find an action"><ww-command-item value="create" (select)="create()">Create project</ww-command-item></ww-command>`.
 */
@Component({
  selector: "ww-command",
  imports: [CommandShortcut, NgTemplateOutlet, Rest],
  template: `
    <ng-template #row let-option let-place="place">
      <!-- Keeps focus in the field, so typing goes on. The keys that move between options go to the field. -->
      <li
        role="option"
        data-slot="command-item"
        [id]="idOf(option.value)"
        [attr.aria-selected]="option.value === activeValue()"
        [attr.aria-disabled]="option.disabled || null"
        [attr.data-disabled]="option.disabled ? '' : null"
        [attr.data-highlighted]="option.value === activeValue() ? '' : null"
        [class]="place ? virtualItemClasses : itemClasses"
        [attr.data-index]="place?.index"
        [style.top.px]="place?.start"
        [attr.aria-posinset]="place?.posinset"
        [attr.aria-setsize]="place ? setsize() : null"
        (mousedown)="$event.preventDefault()"
        (pointermove)="option.disabled || highlighted.set(option.value)"
        (click)="activate(option)"
      >
        @if (option.item.leadingIcon(); as icon) {<span aria-hidden="true"><ng-container [ngTemplateOutlet]="icon" /></span>}
        <span class="min-w-0 truncate">@if (live()) {<ng-container [ngTemplateOutlet]="option.item.label()" />} @else {{{ option.text }}}</span>
        @if (option.item.shortcutTemplate() || option.item.shortcut()) {
          <span data-slot="command-shortcut-container" [class]="shortcutClasses">
            @if (option.item.shortcutTemplate(); as shortcut) {<ng-container [ngTemplateOutlet]="shortcut" />} @else {<kbd wwCommandShortcut>{{ option.item.shortcut() }}</kbd>}
          </span>
        }
      </li>
    </ng-template>
    <ng-template #groupLabel let-group let-id="id">
      <li [attr.id]="id ?? null" role="presentation" aria-hidden="true" [attr.data-index]="group.labelRow" [style.top.px]="layout().starts[group.labelRow]" data-slot="command-label" [class]="virtualLabelClasses">{{ group.heading }}</li>
    </ng-template>
    <div data-slot="command" [class]="classes()" [wwRest]="rest">
      <span hidden><ng-content /></span>
      <input
        #input
        data-slot="command-input"
        role="combobox"
        [attr.aria-label]="label()"
        aria-expanded="true"
        [attr.aria-controls]="listId"
        aria-autocomplete="list"
        [attr.aria-activedescendant]="activeId()"
        autocomplete="off"
        [placeholder]="placeholder()"
        [class]="inputClasses"
        [value]="search()"
        (compositionstart)="composing = true"
        (compositionend)="composing = false"
        (input)="typed($event)"
      />
      <ul #list [id]="listId" role="listbox" [attr.aria-label]="label()" data-slot="command-list" [attr.data-virtual]="virtual() ? '' : null" [class]="virtual() ? virtualListClasses : listClasses" (scroll)="readScroll()">
        @if (virtual()) {
          <li role="presentation" aria-hidden="true" data-slot="command-spacer" [style.height.px]="layout().total"></li>
          @for (run of runs(); track run.group ? "group " + run.group.entry : "rows " + run.places[0]) {
            @if (!run.group) {
              @for (index of run.places; track rows()[index]?.key) {
                @if (rows()[index]?.kind === "option") {
                  <ng-container [ngTemplateOutlet]="row" [ngTemplateOutletContext]="placed(index)" />
                } @else {
                  <li role="presentation" aria-hidden="true" [attr.data-index]="index" [style.top.px]="layout().starts[index]" [class]="virtualSeparatorClasses"><div data-slot="command-separator" [class]="separatorClasses"></div></li>
                }
              }
            } @else if (run.options.length) {
              <li role="presentation">
                <ul role="group" [attr.aria-labelledby]="listId + '_group_' + run.group.entry" data-slot="command-group">
                  <ng-container [ngTemplateOutlet]="groupLabel" [ngTemplateOutletContext]="{ $implicit: run.group, id: listId + '_group_' + run.group.entry }" />
                  @for (index of run.options; track rows()[index]?.key) {<ng-container [ngTemplateOutlet]="row" [ngTemplateOutletContext]="placed(index)" />}
                </ul>
              </li>
            } @else {
              <ng-container [ngTemplateOutlet]="groupLabel" [ngTemplateOutletContext]="{ $implicit: run.group }" />
            }
          }
        } @else {
          @for (entry of entries(); track entry.kind === "item" ? "item " + entry.option.value : entry.kind + " " + $index) {
            @if (entry.kind === "item") {
              <ng-container [ngTemplateOutlet]="row" [ngTemplateOutletContext]="{ $implicit: entry.option }" />
            } @else if (entry.kind === "separator") {
              <li role="presentation" aria-hidden="true" data-slot="command-separator" [class]="separatorClasses"></li>
            } @else {
              <li role="presentation">
                <ul role="group" [attr.aria-label]="entry.heading" data-slot="command-group">
                  <li role="presentation" aria-hidden="true" data-slot="command-label" [class]="labelClasses">{{ entry.heading }}</li>
                  @for (option of entry.options; track option.value) {<ng-container [ngTemplateOutlet]="row" [ngTemplateOutletContext]="{ $implicit: option }" />}
                </ul>
              </li>
            }
          }
        }
      </ul>
      @if (!options().length) {<p data-slot="command-empty" role="status" [class]="emptyClasses">{{ emptyText() }}</p>}
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Command extends Part {
  /** Names the search field and the list of results. */
  readonly label = input.required<string>()
  readonly placeholder = input("Search actions…")
  readonly emptyText = input("No results found.")
  /** The search: bind it with [(search)]. */
  readonly search = model("")
  /** Arrow keys wrap from the last option to the first. Default true. */
  readonly loop = input(true, { transform: booleanAttribute })

  readonly parts = new Collection<CommandEntry>()
  private readonly dialog = inject(CommandDialog, { optional: true })
  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>("input")
  private readonly listRef = viewChild.required<ElementRef<HTMLElement>>("list")

  protected readonly listId = useId("command")
  protected readonly highlighted = signal<string | undefined>(undefined)
  protected composing = false
  // The server and the first render write an option's words. Its content moves in after that, because Angular can't
  // hydrate content that the server drew away from where the app wrote it.
  protected readonly live = signal(false)

  private readonly all = computed(() => this.parts.items().map((part) => part.entry()))
  protected readonly entries = computed(() => filterEntries(this.all(), this.search()))
  protected readonly options = computed(() => optionsIn(this.entries()))
  private readonly enabled = computed(() => this.options().filter((option) => !option.disabled))
  protected readonly activeValue = computed(() => {
    const highlighted = this.highlighted()
    return this.enabled().some((option) => option.value === highlighted) ? highlighted : this.enabled()[0]?.value
  })
  protected readonly activeId = computed(() => {
    const value = this.activeValue()
    return value === undefined ? null : optionId(this.listId, value)
  })
  protected readonly virtual = computed(() => this.options().length > COMMAND_VIRTUAL_THRESHOLD)

  // The virtual list: the scroll offset and viewport of the list, and the measured row heights by key.
  private readonly scroll = signal({ offset: 0, viewport: COMMAND_LIST_VIEWPORT })
  private readonly measured = new Map<string, number>()
  private readonly version = signal(0)
  protected readonly rows = computed(() => (this.virtual() ? rowsOf(this.entries()) : []))
  protected readonly layout = computed(() => {
    this.version()
    const rows = this.rows()
    return virtualLayout(rows.length, (index) => this.measured.get(rows[index].key) ?? COMMAND_ROW_ESTIMATE[rows[index].kind])
  })
  protected readonly setsize = computed(() => this.rows().reduce((total, row) => total + (row.kind === "option" ? 1 : 0), 0))
  // Above the threshold only the rows in and near view are in the page, plus the highlighted option wherever it is, so
  // aria-activedescendant always names an element. The mounted options of a group sit in a role="group" named by its
  // heading, and that heading stays mounted with them even when it is scrolled out of view.
  protected readonly runs = computed(() => {
    const rows = this.rows()
    const { offset, viewport } = this.scroll()
    const range = visibleRange(this.layout(), offset, viewport, 4)
    const shown: number[] = []
    if (range) for (let index = range.start; index <= range.end; index += 1) shown.push(index)
    const activeRow = rows.findIndex((row) => row.kind === "option" && row.option.value === this.activeValue())
    if (activeRow !== -1 && !shown.includes(activeRow)) shown.push(activeRow)
    shown.sort((a, b) => a - b)
    const runs: { group?: RowGroup; places: number[]; options: number[] }[] = []
    for (const index of shown) {
      const row = rows[index]
      const group = row.kind === "separator" ? undefined : row.group
      let run = runs.at(-1)
      if (!run || !group || run.group !== group) runs.push((run = { group, places: [], options: [] }))
      run.places.push(index)
      if (row.kind === "option") run.options.push(index)
    }
    return runs
  })

  protected readonly classes = computed(() => cn(commandClassName, this.class()))
  protected readonly inputClasses = commandInputClassName
  protected readonly listClasses = comboboxListClassName
  protected readonly virtualListClasses = cn(comboboxListClassName, "relative")
  protected readonly itemClasses = cn(commandItemClassName)
  protected readonly virtualItemClasses = cn(commandItemClassName, commandVirtualRowClassName)
  protected readonly labelClasses = selectLabelClassName
  protected readonly virtualLabelClasses = cn(selectLabelClassName, commandVirtualRowClassName)
  protected readonly separatorClasses = commandSeparatorClassName
  protected readonly virtualSeparatorClasses = cn(commandVirtualRowClassName, commandVirtualSeparatorClassName)
  protected readonly shortcutClasses = cn(commandShortcutClassName, "inline-flex items-center")
  protected readonly emptyClasses = comboboxEmptyClassName

  constructor() {
    super()
    listenAfterApp("keydown", (event) => this.keydown(event))
    this.dialog?.command.set(this)
    // The bridge lists the options a person sees for the current search; select takes any option, as Enter on a search
    // for it would.
    useAgentControl(() => ({
      kind: "command",
      element: () => this.inputRef().nativeElement,
      state: () => ({
        search: this.search(),
        options: this.options().map((option) => ({ value: option.value, label: option.text, disabled: option.disabled })),
      }),
      actions: {
        search: ({ value }) => setFieldValue(this.inputRef().nativeElement, String(value ?? "")),
        select: ({ value }) => {
          const option = optionsIn(this.all()).find((item) => item.value === String(value))
          if (!option) throw new Error(`No option ${String(value)}.`)
          if (option.disabled) throw new Error(`${String(value)} is disabled.`)
          this.activate(option)
        },
      },
    }))
    // The highlighted option scrolls into view while the field has focus.
    afterRenderEffect(() => {
      const id = this.activeId()
      const field = this.inputRef().nativeElement
      if (id && field.ownerDocument.activeElement === field) field.ownerDocument.getElementById(id)?.scrollIntoView?.({ block: "nearest" })
    })
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      this.live.set(true)
      this.readScroll()
      if (typeof ResizeObserver === "undefined") return
      const observer = new ResizeObserver(() => this.readScroll())
      observer.observe(this.listRef().nativeElement)
      destroyRef.onDestroy(() => observer.disconnect())
    })
    afterRenderEffect((onCleanup) => {
      if (!this.runs().length) return
      const drawn = Array.from(this.listRef().nativeElement.querySelectorAll("[data-index]"))
      untracked(() => drawn.forEach((element) => this.measure(element)))
      if (typeof ResizeObserver === "undefined") return
      const observer = new ResizeObserver((changes) => changes.forEach(({ target }) => this.measure(target)))
      drawn.forEach((element) => observer.observe(element))
      onCleanup(() => observer.disconnect())
    })
  }

  focus(options?: FocusOptions) {
    this.inputRef().nativeElement.focus(options)
  }

  protected idOf(value: string) {
    return optionId(this.listId, value)
  }
  /** An option of the virtual list, with where it stands. */
  protected placed(index: number) {
    const row = this.rows()[index] as Extract<Row, { kind: "option" }>
    return { $implicit: row.option, place: { index, start: this.layout().starts[index], posinset: row.posinset } }
  }
  protected readScroll() {
    const element = this.listRef().nativeElement
    const next = { offset: element.scrollTop, viewport: element.clientHeight || COMMAND_LIST_VIEWPORT }
    const { offset, viewport } = this.scroll()
    if (offset !== next.offset || viewport !== next.viewport) this.scroll.set(next)
  }
  private measure(element: Element) {
    const index = Number(element.getAttribute("data-index"))
    const row = this.rows()[index]
    if (!row) return
    const size = element.getBoundingClientRect().height
    // A row with no box yet (not laid out) keeps its estimate.
    if (!(size > 0)) return
    const { starts, sizes } = this.layout()
    const previous = this.measured.get(row.key) ?? sizes[index]
    if (this.measured.has(row.key) && size === previous) return
    this.measured.set(row.key, size)
    const list = this.listRef().nativeElement
    // A row above the view that grows would push the visible rows down; scroll by the same amount so they stay put.
    if (starts[index] < list.scrollTop && size !== previous) list.scrollTop += size - previous
    this.version.update((version) => version + 1)
  }

  protected typed(event: Event) {
    this.highlighted.set(undefined)
    this.search.set((event.target as HTMLInputElement).value)
  }
  protected activate(option: Option) {
    if (option.disabled || this.composing) return
    option.item.select.emit(option.value)
    this.dialog?.open.set(false)
  }

  private keydown(event: KeyboardEvent) {
    if (event.target !== this.inputRef().nativeElement) return
    if (this.composing || event.isComposing || event.keyCode === 229) return
    const enabled = this.enabled()
    const index = enabled.findIndex((option) => option.value === this.activeValue())
    const { key } = event
    if (key === "ArrowDown" || key === "ArrowUp" || key === "Home" || key === "End") {
      event.preventDefault()
      if (!enabled.length) return
      let next: number
      if (key === "Home") next = 0
      else if (key === "End") next = enabled.length - 1
      else {
        next = index + (key === "ArrowDown" ? 1 : -1)
        if (next < 0 || next >= enabled.length) next = this.loop() ? (next + enabled.length) % enabled.length : index
      }
      this.highlighted.set(enabled[next].value)
      return
    }
    if (key === "Enter") {
      event.preventDefault()
      if (enabled[index]) this.activate(enabled[index])
    }
  }
}

function commandAround(part: string) {
  const command = inject(Command, { optional: true })
  if (!command) throw new Error(`${part} must be inside Command`)
  return command
}

/** Draws the palette in the dialog, where its parts find the dialog around them. */
@Directive({ selector: "ng-container[wwCommandDialogBody]" })
export class CommandDialogBody {
  readonly wwCommandDialogBody = input.required<TemplateRef<unknown>>()

  constructor() {
    const container = inject(ViewContainerRef)
    const injector = inject(Injector)
    const { descriptionId } = inject(Dialog)
    if (!inject(CommandDialog).description()) descriptionId.set(null)
    effect(() => {
      const template = this.wwCommandDialogBody()
      untracked(() => {
        container.clear()
        container.createEmbeddedView(template, {}, { injector })
      })
    })
  }
}

/**
 * A Command in a dialog, for a palette that opens with a shortcut. Its content stands in an `<ng-template>`, so each
 * opening starts with an empty search:
 * `<ww-command-dialog title="Workspace actions" [(open)]="open"><ng-template><ww-command label="Find an action">…</ww-command></ng-template></ww-command-dialog>`.
 */
@Component({
  selector: "ww-command-dialog",
  imports: [CommandDialogBody, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Portal],
  template: `
    <ng-container wwDialog [(open)]="open" [modal]="modal()">
      <!-- A palette is opened from the keyboard many times a day, so it opens and closes at once, with no animation. -->
      <ww-dialog-content *wwPortal [class]="motionClasses" [overlayClass]="motionClasses" (openAutoFocus)="focusSearch($event)" (compositionstart)="composing = true" (compositionend)="composing = false" (escape)="escape($event)">
        <div wwDialogHeader>
          <h2 wwDialogTitle>{{ title() }}</h2>
          @if (description()) {<p wwDialogDescription>{{ description() }}</p>}
        </div>
        <ng-container [wwCommandDialogBody]="content()" />
      </ww-dialog-content>
    </ng-container>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommandDialog {
  readonly title = input.required<string>()
  readonly description = input<string>()
  /** [(open)] opens and closes it from the app. Escape and choosing an action write back to it. */
  readonly open = model(false)
  /** false lets the page behind take focus and scroll. Default true. */
  readonly modal = input(true, { transform: booleanAttribute })

  readonly command = signal<Command | null>(null)
  protected readonly content = contentChild.required(TemplateRef)
  protected readonly motionClasses = commandDialogMotionClassName
  protected composing = false

  protected focusSearch(event: Event) {
    this.composing = false
    const command = this.command()
    if (!command) return
    event.preventDefault()
    command.focus()
  }
  // A key that ends an input method's composition is not the user leaving the palette.
  protected escape(press: OverlayEvent<KeyboardEvent>) {
    if (this.composing || press.event.keyCode === 229) press.preventDefault()
  }
}
