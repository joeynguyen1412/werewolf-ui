import { NgTemplateOutlet } from "@angular/common"
import { outputFromObservable } from "@angular/core/rxjs-interop"
import { ChangeDetectionStrategy, Component, ElementRef, Injectable, TemplateRef, afterRenderEffect, booleanAttribute, computed, contentChild, inject, input, linkedSignal, model, signal, viewChild, type Signal } from "@angular/core"
import IconCheck from "@tabler/icons-angular/icons/IconCheck"
import IconChevronRight from "@tabler/icons-angular/icons/IconChevronRight"
import IconMinus from "@tabler/icons-angular/icons/IconMinus"
import { Subject } from "rxjs"

import { labelledName, useAgentControl, type AgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { Collection } from "@/registry/werewolf/angular/lib/collection"
import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { useInitial, usePresence } from "@/registry/werewolf/angular/lib/presence"
import { cn } from "@/registry/werewolf/lib/utils"

type TreeEntry = {
  value: string
  label: Content
  /** The words typeahead matches. */
  text: string
  icon?: TemplateRef<unknown>
  trailing: Content
  disabled: boolean
  children: TreeEntry[]
}

export type TreeNode = Omit<TreeEntry, "children"> & {
  depth: number
  parent: string | null
  children: string[]
  /** Position among siblings, for aria-posinset. */
  position: number
  siblings: number
}

export type TreeSize = "sm" | "md"

export type SelectionMode = "none" | "single" | "multiple"

// Token bindings mirror components/tree.spec.json. Rows are flat siblings indented by spacing-lg per level, so the focus
// ring and the selected fill cover one row and never the rows under it. A selected row takes the muted accent pair.
export const treeClassName = "flex min-w-0 flex-col gap-2xs font-sans outline-hidden"

export const treeItemClassName = [
  "relative flex min-w-0 cursor-default select-none items-center gap-xs rounded-element pe-sm text-sm text-text-primary",
  "outline-hidden transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "data-selected:bg-accent-muted data-selected:text-text-on-muted",
  "data-disabled:pointer-events-none data-disabled:text-text-disabled data-disabled:[&_svg]:text-icon-disabled",
].join(" ")

export const treeItemSizeClassNames: Record<TreeSize, string> = {
  sm: "min-h-(--size-element-sm)",
  md: "min-h-(--size-element-md)",
}

export const treeToggleClassName =
  "inline-flex size-4 shrink-0 items-center justify-center text-icon-secondary transition-none motion-safe:transition-transform duration-medium ease-standard rtl:-scale-x-100 data-expanded:rotate-90 rtl:data-expanded:-rotate-90"

export const treeCheckboxClassName = [
  "inline-flex size-4 shrink-0 items-center justify-center rounded-inner border border-border-control bg-background-sunken shadow-inset",
  "transition-control duration-fast ease-standard [&_svg]:text-icon-on-accent",
  "data-[checked=true]:border-transparent data-[checked=true]:bg-accent data-[checked=true]:inset-shadow-none data-[checked=true]:glow-accent data-[checked=mixed]:border-transparent data-[checked=mixed]:bg-accent data-[checked=mixed]:inset-shadow-none data-[checked=mixed]:glow-accent",
  "in-data-disabled:border-transparent in-data-disabled:bg-background-disabled in-data-disabled:shadow-none in-data-disabled:inset-shadow-none",
].join(" ")

export const treeContentClassName = "flex min-w-0 flex-1 items-center gap-xs"

// The rows under an open branch sit in one generic wrapper that grows and shrinks like Collapsible, so the rows below
// move with it. It clips only while it moves: once open and settled it stops clipping, so a row's focus ring shows.
export const treeGroupClassName = [
  "flex min-w-0 flex-col gap-2xs overflow-hidden data-settled:overflow-visible",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")

export const treeIconClassName = "inline-flex shrink-0 items-center [&_svg]:text-icon-secondary data-selected:[&_svg]:text-icon-accent data-disabled:[&_svg]:text-icon-disabled"

export const treeLabelClassName = "min-w-0 flex-1 truncate"

export const treeTrailingClassName = "flex shrink-0 items-center gap-xs text-xs text-text-secondary"

/** The listed items as one map in written order, parents before their children. */
export function collectTree(entries: TreeEntry[]): { nodes: Map<string, TreeNode>; roots: string[] } {
  const nodes = new Map<string, TreeNode>()
  const walk = (list: TreeEntry[], depth: number, parent: string | null): string[] =>
    list.map((entry, position) => {
      const node: TreeNode = { ...entry, depth, parent, children: [], position, siblings: list.length }
      nodes.set(node.value, node)
      node.children = walk(entry.children, depth + 1, node.value)
      return node.value
    })
  return { nodes, roots: walk(entries, 0, null) }
}

/** The rows on screen: every root, and the children of each open branch, depth first. */
export function visibleValues(nodes: Map<string, TreeNode>, roots: readonly string[], expanded: ReadonlySet<string>): string[] {
  const out: string[] = []
  const walk = (values: readonly string[]) => {
    for (const value of values) {
      out.push(value)
      const node = nodes.get(value)!
      if (node.children.length && expanded.has(value)) walk(node.children)
    }
  }
  walk(roots)
  return out
}

function leavesOf(nodes: Map<string, TreeNode>, value: string): string[] {
  const node = nodes.get(value)
  if (!node) return []
  if (!node.children.length) return [value]
  return node.children.flatMap((child) => leavesOf(nodes, child))
}

/** Check state of an item: a leaf is on or off, a branch is on when all its leaves are, mixed when some are. */
export function checkState(nodes: Map<string, TreeNode>, value: string, selected: ReadonlySet<string>): boolean | "mixed" {
  const leaves = leavesOf(nodes, value).filter((leaf) => !nodes.get(leaf)!.disabled)
  if (!leaves.length) return selected.has(value)
  const on = leaves.filter((leaf) => selected.has(leaf)).length
  return on === 0 ? false : on === leaves.length ? true : "mixed"
}

/** Checks or unchecks an item and everything under it, then marks each branch whose leaves are all checked. */
export function toggleChecked(nodes: Map<string, TreeNode>, selected: readonly string[], value: string): string[] {
  const set = new Set(selected)
  const turnOn = checkState(nodes, value, set) !== true
  const mark = (target: string) => {
    const node = nodes.get(target)!
    if (node.disabled) return
    if (turnOn) set.add(target)
    else set.delete(target)
    node.children.forEach(mark)
  }
  mark(value)
  for (const [key, node] of nodes) {
    if (!node.children.length) continue
    if (checkState(nodes, key, set) === true) set.add(key)
    else set.delete(key)
  }
  return [...nodes.keys()].filter((key) => set.has(key))
}

/** The values from `anchor` to `target`, inclusive, in the order of `items`. An unknown anchor selects only the target. */
export function selectRange(items: readonly string[], anchor: string | null, target: string): string[] {
  const end = items.indexOf(target)
  if (end === -1) return []
  const start = anchor === null ? -1 : items.indexOf(anchor)
  if (start === -1) return [target]
  const [low, high] = start <= end ? [start, end] : [end, start]
  return items.slice(low, high + 1)
}

/**
 * The next selection after a press on `target`. Single mode replaces the selection. Multiple mode toggles the target;
 * with Shift it selects the range from the anchor, added to the current selection when Ctrl or Cmd is held too.
 */
export function nextSelection(
  selected: readonly string[],
  target: string,
  { mode, items, anchor, modifiers = {} }: { mode: SelectionMode; items: readonly string[]; anchor: string | null; modifiers?: { shiftKey?: boolean; metaKey?: boolean; ctrlKey?: boolean } },
): string[] {
  if (mode === "none") return [...selected]
  if (mode === "single") return selected.length === 1 && selected[0] === target ? [] : [target]
  if (modifiers.shiftKey) {
    const range = selectRange(items, anchor, target)
    if (!(modifiers.metaKey || modifiers.ctrlKey)) return range
    const merged = new Set([...selected, ...range])
    return items.filter((item) => merged.has(item))
  }
  if (selected.includes(target)) return selected.filter((value) => value !== target)
  const merged = new Set([...selected, target])
  return items.filter((item) => merged.has(item))
}

/** Up and Down move one enabled row, Home and End go to the first and last; anything else is not a move. */
export function moveRow(current: number, count: number, key: string, disabled: (index: number) => boolean): number | null {
  if (count <= 0) return null
  const enabled = [...Array(count).keys()].filter((index) => !disabled(index))
  if (key === "Home") return enabled[0] ?? current
  if (key === "End") return enabled.at(-1) ?? current
  const step = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0
  if (!step) return null
  if (current < 0 || current >= count) return (step === 1 ? enabled[0] : enabled.at(-1)) ?? current
  for (let index = current + step; index >= 0 && index < count; index += step) if (!disabled(index)) return index
  return current
}

/** The row whose label starts with what was typed, after the current one; one letter typed again cycles. */
export function matchTypeahead(buffer: string, current: number, count: number, getLabel: (index: number) => string): number | null {
  if (!buffer || count <= 0) return null
  const query = buffer.toLowerCase()
  const cycling = query.length > 1 && [...query].every((character) => character === query[0])
  const needle = cycling ? query[0] : query
  const start = query.length === 1 || cycling ? current + 1 : Math.max(current, 0)
  for (let offset = 0; offset < count; offset += 1) {
    const index = (start + offset + count) % count
    if (getLabel(index).toLowerCase().startsWith(needle)) return index
  }
  return null
}

type Modifiers = { shiftKey?: boolean; metaKey?: boolean; ctrlKey?: boolean }

/** The items of one level: the Tree's own, or those nested in an item. */
@Injectable()
class Level {
  readonly items = new Collection<TreeItem>()
  readonly entries: Signal<TreeEntry[]> = computed(() => this.items.items().map((item) => item.entry()))
}

/**
 * The rows under a branch. The wrapper has no role, so the rows stay owned by the tree with their own aria-level. A closing
 * branch is inert at once, because rows that shrink away must not take focus or be read, and stays mounted until its exit
 * animation ends.
 */
@Component({
  selector: "ww-tree-branch",
  imports: [NgTemplateOutlet],
  template: `
    @if (present()) {
      <div #group data-slot="tree-group" [attr.data-state]="open() ? 'open' : 'closed'" [attr.data-initial]="initial() || null" [attr.data-settled]="(open() && settled()) || null" [attr.inert]="open() ? null : ''" [class]="groupClasses" (transitionend)="grown($event)">
        <ng-container [ngTemplateOutlet]="rows()" />
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class TreeBranch {
  readonly open = input.required<boolean>()
  protected readonly rows = contentChild.required(TemplateRef)

  private readonly group = viewChild<ElementRef<HTMLElement>>("group")
  protected readonly present = usePresence(this.open, () => this.group()?.nativeElement)
  protected readonly initial = useInitial(this.open)
  // Open and done growing, it stops clipping, so a row's focus ring shows. With no transition it is done at once.
  protected readonly settled = linkedSignal<boolean, boolean>({ source: this.open, computation: (open, previous) => open && !previous })
  protected readonly groupClasses = treeGroupClassName

  constructor() {
    afterRenderEffect(() => {
      const group = this.group()?.nativeElement
      if (this.open() && group && !(Number.parseFloat(getComputedStyle(group).transitionDuration) > 0)) this.settled.set(true)
    })
  }

  protected grown(event: TransitionEvent) {
    if (event.target === event.currentTarget && this.open()) this.settled.set(true)
  }
}

/**
 * Items inside items, such as files in folders. The TreeItems inside say what is in it, and the Tree draws the rows:
 * `<ww-tree aria-label="Files" [(value)]="picked"><ww-tree-item value="src" label="src">…</ww-tree-item></ww-tree>`.
 */
@Component({
  selector: "ww-tree",
  imports: [Icon, NgTemplateOutlet, Rest, TreeBranch],
  template: `
    <ng-template #level let-items>
      @for (item of items; track item) {
        @let row = view(item);
        @let node = row.node;
        <div
          role="treeitem"
          data-slot="tree-item"
          [id]="idOf(item)"
          [attr.aria-level]="node.depth + 1"
          [attr.aria-setsize]="node.siblings"
          [attr.aria-posinset]="node.position + 1"
          [attr.aria-expanded]="row.branch ? row.open : null"
          [attr.aria-selected]="selects() ? row.selected : null"
          [attr.aria-checked]="row.checked"
          [attr.aria-disabled]="node.disabled || null"
          [attr.tabindex]="item === active() ? 0 : -1"
          [attr.data-value]="item"
          [attr.data-selected]="row.selected || null"
          [attr.data-disabled]="node.disabled || null"
          [class]="rowClasses()"
          [style.padding-inline-start]="'calc(var(--spacing-xs) + ' + node.depth + ' * var(--spacing-lg))'"
          (focus)="focused.set(item)"
          (keydown)="keydown(item, $event)"
          (click)="press(item, $event)"
          (dblclick)="node.disabled || actions.next(item)"
        >
          <span data-slot="tree-toggle" aria-hidden="true" [attr.data-expanded]="(row.branch && row.open) || null" [class]="toggleClasses" (click)="toggle(item, $event)">
            @if (row.branch) {<svg [wwIcon]="IconChevronRight" size="16"></svg>}
          </span>
          <span data-slot="tree-content" [class]="contentClasses">
            @if (checkboxes()) {
              <span data-slot="tree-checkbox" aria-hidden="true" [attr.data-checked]="row.checked" [class]="checkboxClasses">
                @if (row.checked === true) {<svg [wwIcon]="IconCheck" size="16"></svg>} @else if (row.checked === "mixed") {<svg [wwIcon]="IconMinus" size="16"></svg>}
              </span>
            }
            @if (node.icon) {<span data-slot="tree-icon" aria-hidden="true" [attr.data-selected]="row.selected || null" [attr.data-disabled]="node.disabled || null" [class]="iconClasses"><ng-container [ngTemplateOutlet]="node.icon" /></span>}
            <span data-slot="tree-label" [class]="labelClasses">@if (isTemplate(node.label)) {<ng-container [ngTemplateOutlet]="node.label" />} @else {{{ node.label }}}</span>
            @if (node.trailing) {<span data-slot="tree-trailing" [class]="trailingClasses">@if (isTemplate(node.trailing)) {<ng-container [ngTemplateOutlet]="node.trailing" />} @else {{{ node.trailing }}}</span>}
          </span>
        </div>
        @if (row.branch) {
          <ww-tree-branch [open]="row.open"><ng-template><ng-container [ngTemplateOutlet]="level" [ngTemplateOutletContext]="{ $implicit: node.children }" /></ng-template></ww-tree-branch>
        }
      }
    </ng-template>
    <div #root data-slot="tree" role="tree" [attr.aria-multiselectable]="mode() === 'multiple' || null" [attr.data-size]="size()" [class]="classes()" [wwRest]="rest">
      <!-- The items, which draw nothing: they say what the rows are and in what order. -->
      <span hidden><ng-content /></span>
      <ng-container [ngTemplateOutlet]="level" [ngTemplateOutletContext]="{ $implicit: tree().roots }" />
    </div>
  `,
  providers: [Level],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Tree extends Part {
  /** none: items only expand and run the action. single: one selected item. multiple: several, with Shift ranges. */
  readonly selectionMode = input<SelectionMode>("single")
  /** The values of the selected items: bind it with [(value)]. In single mode it holds at most one. */
  readonly value = model<readonly string[]>()
  /** The values of the open branches: bind it with [(expanded)]. */
  readonly expanded = model<readonly string[]>()
  /**
   * A check box on every item, for multiple selection. A branch is checked when all items under it are, and mixed when
   * some are; checking it checks everything under it.
   */
  readonly checkboxes = input(false, { transform: booleanAttribute })
  readonly size = input<TreeSize>("md")
  protected readonly actions = new Subject<string>()
  /** Enter or a double click on an item, such as opening a file. */
  readonly action = outputFromObservable(this.actions)

  private readonly level = inject(Level, { self: true })
  private readonly root = viewChild.required<ElementRef<HTMLElement>>("root")
  private readonly baseId = useId("tree")
  protected readonly mode = computed<SelectionMode>(() => (this.checkboxes() ? "multiple" : this.selectionMode()))
  protected readonly selects = computed(() => this.mode() !== "none" && !this.checkboxes())
  private readonly selected = computed(() => this.value() ?? [])
  private readonly selectedSet = computed(() => new Set(this.selected()))
  private readonly open = computed(() => new Set(this.expanded() ?? []))
  protected readonly tree = computed(() => collectTree(this.level.entries()))
  private readonly keys = computed(() => [...this.tree().nodes.keys()])
  private readonly visible = computed(() => visibleValues(this.tree().nodes, this.tree().roots, this.open()))
  private readonly visibleSet = computed(() => new Set(this.visible()))
  private readonly enabled = computed(() => this.visible().filter((item) => !this.node(item).disabled))
  protected readonly focused = signal<string | null>(null)
  /** The one row that takes Tab. */
  protected readonly active = computed(() => {
    const [focused, enabled] = [this.focused(), this.enabled()]
    if (focused !== null && enabled.includes(focused)) return focused
    return enabled.find((item) => this.selectedSet().has(item)) ?? enabled[0] ?? null
  })
  private anchor: string | null = null
  private typed = { buffer: "", at: 0 }

  protected readonly classes = computed(() => cn(treeClassName, this.class()))
  protected readonly rowClasses = computed(() => cn(treeItemClassName, treeItemSizeClassNames[this.size()]))
  protected readonly toggleClasses = treeToggleClassName
  protected readonly contentClasses = treeContentClassName
  protected readonly checkboxClasses = treeCheckboxClassName
  protected readonly iconClasses = treeIconClassName
  protected readonly labelClasses = treeLabelClassName
  protected readonly trailingClasses = treeTrailingClassName
  protected readonly isTemplate = isTemplate
  protected readonly IconCheck = IconCheck
  protected readonly IconChevronRight = IconChevronRight
  protected readonly IconMinus = IconMinus

  constructor() {
    super()
    useAgentControl((): AgentControl => this.agentControl())
  }

  private node(item: string) {
    return this.tree().nodes.get(item)!
  }
  /** What one row shows, from the item's place in the tree and the selection. */
  protected view(item: string) {
    const { nodes } = this.tree()
    const node = this.node(item)
    return {
      node,
      branch: node.children.length > 0,
      open: this.open().has(item),
      selected: this.selects() && this.selectedSet().has(item),
      checked: this.checkboxes() ? checkState(nodes, item, this.selectedSet()) : null,
    }
  }
  protected idOf(item: string) {
    return `${this.baseId}_${this.keys().indexOf(item)}`
  }
  private rowOf(item: string) {
    return this.root().nativeElement.querySelector<HTMLElement>(`[id="${this.idOf(item)}"]`)
  }
  /** What typeahead reads: the text of an item, or the words its label template drew. */
  private textOf(item: string) {
    return this.node(item).text || this.rowOf(item)?.querySelector('[data-slot="tree-label"]')?.textContent?.trim() || ""
  }

  private setSelected(next: string[]) {
    const selected = this.selected()
    if (next.length !== selected.length || next.some((item, index) => item !== selected[index])) this.value.set(next)
  }
  private setOpen(item: string, open: boolean) {
    const expanded = this.expanded() ?? []
    if (expanded.includes(item) !== open) this.expanded.set(open ? [...expanded, item] : expanded.filter((entry) => entry !== item))
  }
  private focusItem(item: string) {
    this.focused.set(item)
    this.rowOf(item)?.focus()
  }

  private resolveAnchor(item: string | null) {
    const { nodes } = this.tree()
    const visible = this.visibleSet()
    let current = item
    while (current !== null) {
      const node = nodes.get(current)
      if (!node) return null
      if (visible.has(current)) return node.disabled ? null : current
      current = node.parent
    }
    return null
  }
  private anchorFor(target: string, fallback: string | null = null) {
    const resolved = this.resolveAnchor(this.anchor ?? this.selected().at(-1) ?? fallback)
    this.anchor = resolved ?? target
    return resolved
  }

  protected press(item: string, modifiers: Modifiers = {}) {
    if (this.node(item).disabled) return
    if (this.checkboxes()) return this.setSelected(toggleChecked(this.tree().nodes, this.selected(), item))
    const mode = this.mode()
    if (mode === "none") return
    const currentAnchor = modifiers.shiftKey ? this.anchorFor(item) : this.anchor
    this.setSelected(nextSelection(this.selected(), item, { mode, items: this.enabled(), anchor: currentAnchor, modifiers }))
    if (!modifiers.shiftKey) this.anchor = item
  }
  private select(item: string) {
    if (this.mode() === "none" || this.node(item).disabled) return
    this.anchor = item
    this.setSelected(this.mode() === "single" ? [item] : this.enabled().filter((entry) => entry === item || this.selectedSet().has(entry)))
  }
  private extendTo(item: string, fallback?: string) {
    this.setSelected(selectRange(this.enabled(), this.anchorFor(item, fallback), item))
  }
  protected toggle(item: string, event: Event) {
    const node = this.node(item)
    if (!node.children.length || node.disabled) return
    event.stopPropagation()
    this.setOpen(item, !this.open().has(item))
    this.focused.set(item)
  }

  protected keydown(item: string, event: KeyboardEvent) {
    const node = this.node(item)
    const visible = this.visible()
    const index = visible.indexOf(item)
    const branch = node.children.length > 0
    const open = this.open().has(item)
    const picks = this.mode() === "multiple" && !this.checkboxes()
    const rtl = getComputedStyle(event.currentTarget as HTMLElement).direction === "rtl"
    const key = rtl && event.key === "ArrowLeft" ? "ArrowRight" : rtl && event.key === "ArrowRight" ? "ArrowLeft" : event.key

    if (key === "ArrowRight") {
      event.preventDefault()
      if (!branch) return
      if (!open) return this.setOpen(item, true)
      const child = node.children.find((entry) => !this.node(entry).disabled)
      if (child) this.focusItem(child)
      return
    }
    if (key === "ArrowLeft") {
      event.preventDefault()
      if (branch && open) this.setOpen(item, false)
      else if (node.parent) this.focusItem(node.parent)
      return
    }
    if (key === "Enter") {
      event.preventDefault()
      if (this.selects()) this.select(item)
      this.actions.next(item)
      return
    }
    if (key === " ") {
      event.preventDefault()
      const now = Date.now()
      if (!event.shiftKey && this.typed.buffer !== "" && now - this.typed.at <= 500) {
        this.typed = { buffer: this.typed.buffer + " ", at: now }
        const match = matchTypeahead(this.typed.buffer, index, visible.length, (entry) => this.textOf(visible[entry]))
        if (match !== null) this.focusItem(visible[match])
      } else {
        this.press(item, { shiftKey: event.shiftKey })
      }
      return
    }
    if (key === "*") {
      event.preventDefault()
      const siblings = node.parent ? this.node(node.parent).children : this.tree().roots
      const branches = siblings.filter((entry) => this.node(entry).children.length && !this.open().has(entry) && !this.node(entry).disabled)
      if (branches.length) this.expanded.set([...(this.expanded() ?? []), ...branches])
      return
    }
    if (picks && (event.ctrlKey || event.metaKey) && key.toLowerCase() === "a") {
      event.preventDefault()
      return this.setSelected([...this.enabled()])
    }
    const next = moveRow(index, visible.length, key, (entry) => this.node(visible[entry]).disabled)
    if (next !== null) {
      event.preventDefault()
      if (next === index) return
      this.focusItem(visible[next])
      if (event.shiftKey && picks) this.extendTo(visible[next], item)
      return
    }
    if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return
    const now = Date.now()
    if (now - this.typed.at > 500) this.typed.buffer = ""
    if (event.key === " " && this.typed.buffer === "") return
    this.typed = { buffer: this.typed.buffer + event.key, at: now }
    const match = matchTypeahead(this.typed.buffer, index, visible.length, (entry) => this.textOf(visible[entry]))
    if (match === null) return
    event.preventDefault()
    this.focusItem(visible[match])
  }

  private agentControl(): AgentControl {
    const { nodes } = this.tree()
    const mode = this.mode()
    const checkboxes = this.checkboxes()
    // An item an agent names by value or by label. Like a person, it reaches only the rows on screen.
    const itemOf = (name: unknown) => {
      const key = String(name)
      const item = nodes.has(key) ? key : this.keys().find((entry) => this.textOf(entry) === key)
      if (item === undefined) throw new Error(`No item ${key}.`)
      if (!this.visible().includes(item)) throw new Error(`${key} is in a closed branch. Expand the branch first.`)
      if (this.node(item).disabled) throw new Error(`${key} is disabled.`)
      return item
    }
    const branchOf = (name: unknown) => {
      const item = itemOf(name)
      if (!this.node(item).children.length) throw new Error(`${String(name)} has no items under it.`)
      return item
    }
    const checked = (item: string) => checkState(nodes, item, this.selectedSet())
    return {
      kind: "tree",
      name: () => labelledName(this.root().nativeElement) || "tree",
      element: () => this.root().nativeElement,
      state: () => ({
        selectionMode: mode,
        ...(checkboxes ? { checkboxes: true } : {}),
        value: [...this.selected()],
        expanded: [...(this.expanded() ?? [])],
        items: this.visible().map((item) => {
          const node = this.node(item)
          return {
            value: item,
            label: this.textOf(item),
            level: node.depth + 1,
            ...(node.children.length ? { expanded: this.open().has(item) } : {}),
            ...(checkboxes ? { checked: checked(item) } : mode !== "none" ? { selected: this.selectedSet().has(item) } : {}),
            disabled: node.disabled,
          }
        }),
      }),
      actions: {
        expand: ({ value }) => this.setOpen(branchOf(value), true),
        collapse: ({ value }) => this.setOpen(branchOf(value), false),
        ...(mode === "none"
          ? {}
          : {
              select: ({ value }) => {
                const item = itemOf(value)
                if (!checkboxes) return this.select(item)
                if (checked(item) !== true) this.setSelected(toggleChecked(nodes, this.selected(), item))
              },
              deselect: ({ value }) => {
                const item = itemOf(value)
                if (!checkboxes) return this.setSelected(this.selected().filter((entry) => entry !== item))
                const state = checked(item)
                if (state === false) return
                // A mixed branch checks everything on the first toggle, so it takes two to clear it.
                const all = state === "mixed" ? toggleChecked(nodes, this.selected(), item) : this.selected()
                this.setSelected(toggleChecked(nodes, all, item))
              },
            }),
        ...(this.actions.observed
          ? {
              activate: ({ value }) => {
                const item = itemOf(value)
                if (this.selects()) this.select(item)
                this.actions.next(item)
              },
            }
          : {}),
      },
    }
  }
}

/**
 * One item. It draws nothing itself: the Tree lists it, with the items nested in it, as rows. `<ng-template #icon>` holds a
 * 16px icon before the label, and `#label` and `#trailing` take richer content.
 */
@Component({
  selector: "ww-tree-item",
  template: "<ng-content />",
  providers: [Level],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeItem {
  /** Names the item in the Tree's value and expanded. */
  readonly value = input.required<string>()
  /** The visible name. Also the text typeahead matches, unless textValue is set. */
  readonly label = input<string>("")
  /** Text for typeahead when label is not plain text. */
  readonly textValue = input<string>()
  /** Content at the end of the row, such as a count or a Badge. */
  readonly trailing = input<string | number>()
  readonly disabled = input(false, { transform: booleanAttribute })
  /** A 16px icon before the label, such as a folder or a file type. */
  readonly icon = contentChild("icon", { read: TemplateRef, descendants: false })
  /** The visible name. Also the text typeahead matches, unless textValue is set. */
  readonly labelTemplate = contentChild("label", { read: TemplateRef, descendants: false })
  /** Content at the end of the row, such as a count or a Badge. */
  readonly trailingTemplate = contentChild("trailing", { read: TemplateRef, descendants: false })

  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  private readonly nested = inject(Level, { self: true })
  readonly entry: Signal<TreeEntry> = computed(() => ({
    value: this.value(),
    label: this.labelTemplate() ?? this.label(),
    text: this.textValue() ?? this.label(),
    icon: this.icon(),
    trailing: this.trailingTemplate() ?? this.trailing()?.toString(),
    disabled: this.disabled(),
    children: this.nested.entries(),
  }))

  constructor() {
    inject(Level, { skipSelf: true }).items.join(this)
  }
}
