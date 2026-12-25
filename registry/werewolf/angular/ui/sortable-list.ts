import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, ElementRef, Injector, TemplateRef, afterNextRender, booleanAttribute, computed, contentChild, effect, inject, input, model, signal, untracked, viewChild, type OnInit } from "@angular/core"
import IconGripVertical from "@tabler/icons-angular/icons/IconGripVertical"

import { useAgentControl, type AgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { Collection } from "@/registry/werewolf/angular/lib/collection"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

export type SortableListLabels = {
  /** Name of an item's handle. Default "Move {label}". */
  handle?: string
  /** How to move with the keyboard, read when a handle takes focus. */
  instructions?: string
  pickedUp?: string
  moved?: string
  dropped?: string
  canceled?: string
}

export type SortableListSize = "sm" | "md"

// Token bindings mirror components/sortable-list.spec.json. A column of surface rows with a grip handle at the start.
// The row being moved lifts: raised fill, ring and shadow. The others slide out of its way while a pointer drags it.
export const sortableListRootClassName = "flex min-w-0 flex-col font-sans"

// No text selection while a row is dragged across the others.
export const sortableListListClassName = "isolate flex list-none flex-col gap-xs p-0 data-sorting:select-none"

export const sortableListItemClassName = [
  "relative flex items-center rounded-container border border-transparent bg-background-surface shadow-panel text-sm text-text-primary",
  "transition-control duration-fast ease-standard",
  // While a pointer drags, the other rows slide by the dragged row's height. Off at rest, so a drop that reorders the
  // rows never animates them back from where they slid. Off on the dragged row itself: it sits under the finger with no
  // lag, and only its lift (fill and shadow) fades, through transition-control.
  "motion-safe:in-data-sorting:not-data-dragging:transition-[translate,box-shadow,background-color] motion-safe:in-data-sorting:not-data-dragging:duration-medium",
  // z-sticky lifts the moving row over its neighbors inside the list's own stacking context (isolate).
  // After a drop the row glides the rest of the way into its slot, still above its neighbors.
  "motion-safe:data-settling:transition-[translate,box-shadow,background-color] data-settling:z-sticky",
  "data-dragging:z-sticky data-dragging:border-transparent data-dragging:bg-background-raised data-dragging:shadow-med data-dragging:ring-1 data-dragging:ring-border",
].join(" ")

export const sortableListItemSizeClassNames: Record<SortableListSize, string> = {
  sm: "min-h-(--size-element-md) gap-xs px-sm py-xs",
  md: "min-h-(--size-element-xl) gap-sm px-md py-sm",
}

// A 24px grip with the neutral overlays, extended to size-target-min on touch. touch-none keeps a drag from scrolling.
export const sortableListHandleClassName = [
  "relative inline-flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-inner [&_svg]:text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard outline-hidden",
  "hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "data-dragging:cursor-grabbing data-dragging:[&_svg]:text-icon-primary",
  "disabled:cursor-default disabled:[&_svg]:text-icon-disabled",
].join(" ")

export const sortableListContentClassName = "flex min-w-0 flex-1 items-center gap-sm"

export const defaultSortableListLabels: Required<SortableListLabels> = {
  handle: "Move {label}",
  instructions: "Press Space or Enter to pick up. Use the arrow keys to move, Space or Enter to drop, Escape to cancel.",
  pickedUp: "Picked up {label}. Position {position} of {total}.",
  moved: "{label} moved to position {position} of {total}.",
  dropped: "Dropped {label} at position {position} of {total}.",
  canceled: "Move canceled. {label} is back at position {position} of {total}.",
}

export const fillSortableListLabel = (template: string, words: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => (key in words ? String(words[key]) : match))

/** Moves one value to a new index. */
export function moveValue(order: readonly string[], from: number, to: number): string[] {
  const next = [...order]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

/** The saved order, with values that have no item left out and new items appended in written order. */
export function resolveOrder(saved: readonly string[], present: readonly string[]): string[] {
  const known = new Set(present)
  const kept = saved.filter((value) => known.has(value))
  const placed = new Set(kept)
  return [...kept, ...present.filter((value) => !placed.has(value))]
}

/** Puts one row back after the row it followed in origin, and leaves the others as they are now. */
export function putBack(order: readonly string[], origin: readonly string[], value: string): string[] {
  const next = order.filter((entry) => entry !== value)
  const before = origin.slice(0, origin.indexOf(value)).reverse().find((entry) => next.includes(entry))
  // No such row: indexOf gives -1, and the row goes first.
  next.splice(next.indexOf(before!) + 1, 0, value)
  return next
}

/** The slot a dragged item lands on, from the items' middles along the axis. */
export function sortableReorderTarget(centers: readonly number[], from: number, center: number): number {
  let to = 0
  centers.forEach((itemCenter, index) => {
    if ((index < from && itemCenter < center) || (index > from && itemCenter <= center)) to += 1
  })
  return to
}

export type SortableDrag = { from: number; to: number; delta: number }

/** How far the item at `index` slides while another one is dragged. */
export function sortableReorderOffset(drag: SortableDrag | null, index: number, shift: number): number {
  if (!drag) return 0
  if (index === drag.from) return drag.delta
  if (drag.from < drag.to && index > drag.from && index <= drag.to) return -shift
  if (drag.to < drag.from && index >= drag.to && index < drag.from) return shift
  return 0
}

/**
 * One row of a SortableList: `<ww-sortable-list-item value="revenue" label="Revenue" />`. It draws nothing here: the
 * list draws the row, in the list's order. An `<ng-template>` inside it holds richer content than the label.
 */
@Component({ selector: "ww-sortable-list-item", template: "", changeDetection: ChangeDetectionStrategy.OnPush })
export class SortableListItem extends Part implements OnInit {
  /** Names the item in the list's value. */
  readonly value = input.required<string>()
  /** The item's name in the handle and in what screen readers hear while it moves. An `<ng-template>` takes richer content. */
  readonly label = input.required<string>()
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly content = contentChild(TemplateRef)

  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  readonly attributes = this.rest
  private readonly list = inject(SortableList, { optional: true })
  private readonly destroyRef = inject(DestroyRef)

  ngOnInit() {
    if (!this.list) throw new Error("SortableListItem must be used inside SortableList")
    this.list.collection.join(this, this.destroyRef)
  }
}

type PointerDrag = { value: string; label: string; order: string; stop: () => void }

/**
 * Rows that a person puts in order, with the pointer or the keyboard:
 * `<ww-sortable-list label="Dashboard widgets" [(value)]="order"><ww-sortable-list-item value="revenue" label="Revenue" /></ww-sortable-list>`.
 */
@Component({
  selector: "ww-sortable-list",
  imports: [Icon, NgTemplateOutlet, Rest],
  template: `
    <span hidden><ng-content /></span>
    <div data-slot="sortable-list" [attr.data-size]="size()" [class]="classes()" [wwRest]="rest">
      <ul #list [attr.aria-label]="label()" data-slot="sortable-list-list" [attr.data-disabled]="disabled() || null" [attr.data-sorting]="drag() ? true : null" [class]="listClasses">
        @for (row of rows(); track row.value) {
          <li
            data-slot="sortable-list-item"
            [attr.data-dragging]="row.dragging || null"
            [attr.data-disabled]="row.disabled || null"
            [class]="row.classes"
            [wwRest]="row.item.attributes"
            [style.translate]="row.offset ? '0 ' + row.offset + 'px' : null"
          >
            <button
              type="button"
              data-slot="sortable-list-handle"
              [attr.data-dragging]="row.dragging || null"
              [disabled]="row.disabled"
              [attr.aria-label]="fill(words().handle, { label: row.item.label() })"
              [attr.aria-describedby]="instructionsId"
              [attr.aria-pressed]="grab()?.value === row.value"
              [class]="handleClasses"
              (keydown)="keydown(row.value, row.item.label(), $event)"
              (blur)="blur(row.value, row.item.label())"
              (pointerdown)="pointerdown(row.value, row.item.label(), $event)"
            >
              <svg [wwIcon]="IconGripVertical" size="16" aria-hidden="true"></svg>
            </button>
            <div data-slot="sortable-list-content" [class]="contentClasses">@if (row.item.content(); as content) {<ng-container [ngTemplateOutlet]="content" />} @else {{{ row.item.label() }}}</div>
          </li>
        }
      </ul>
      <span [id]="instructionsId" hidden>{{ words().instructions }}</span>
      <span role="status" aria-live="assertive" aria-atomic="true" class="sr-only">{{ announcement() }}</span>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SortableList extends Part {
  /** Names the list for screen readers: "Dashboard widgets". */
  readonly label = input.required<string>()
  /** Item values in their order: bind it with [(value)]. Items not named here follow, in the order they are written. */
  readonly value = model<string[]>([])
  readonly size = input<SortableListSize>("md")
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly labels = input<SortableListLabels>()

  /** The items, in the order they are written. */
  readonly collection = new Collection<SortableListItem>()
  private readonly byValue = computed(() => new Map(this.collection.items().map((item) => [item.value(), item])))
  private readonly order = computed(() => resolveOrder(this.value() ?? [], [...this.byValue().keys()]))

  protected readonly words = computed(() => ({ ...defaultSortableListLabels, ...this.labels() }))
  protected readonly announcement = signal("")
  // asked: whether a move was asked of the app since the pick up, which Escape then has to take back.
  protected readonly grab = signal<{ value: string; label: string; origin: string[]; asked: boolean } | null>(null)
  protected readonly drag = signal<SortableDrag | null>(null)
  private shift = 0
  // The running pointer drag: its row, the order it was measured in, and how to stop following the pointer.
  private pointerDrag: PointerDrag | null = null
  private moving = false
  // Where the dropped row was on screen when the pointer lifted, so it can glide into its slot instead of jumping.
  private settle: { value: string; top: number } | null = null

  // Each row's place, state and slide while another row is dragged.
  protected readonly rows = computed(() => {
    const drag = this.drag()
    return this.order().map((value, index) => {
      const item = this.byValue().get(value)!
      return {
        value,
        item,
        disabled: this.disabled() || item.disabled(),
        dragging: drag?.from === index || this.grab()?.value === value,
        offset: sortableReorderOffset(drag, index, this.shift),
        classes: cn(sortableListItemClassName, sortableListItemSizeClassNames[this.size()], item.class()),
      }
    })
  })

  private readonly list = viewChild.required<ElementRef<HTMLUListElement>>("list")
  private readonly page = inject(DOCUMENT)
  private readonly injector = inject(Injector)
  protected readonly instructionsId = useId("sortable-list-instructions")

  protected readonly classes = computed(() => cn(sortableListRootClassName, this.class()))
  protected readonly listClasses = sortableListListClassName
  protected readonly handleClasses = sortableListHandleClassName
  protected readonly contentClasses = sortableListContentClassName
  protected readonly fill = fillSortableListLabel
  protected readonly IconGripVertical = IconGripVertical

  constructor() {
    super()
    useAgentControl(() => this.agentControl())
    inject(DestroyRef).onDestroy(() => {
      this.endPointerDrag()
      // Only a pick up has a listener to remove, and the server, which has no window, never has one.
      if (this.grab()) this.putDown()
    })

    // Moving a row in the DOM can take focus from it, whether the move was the person's or the app's. This runs before
    // the rows move, and gives focus back once the new order is on screen.
    let drawn = false
    afterNextRender(() => (drawn = true))
    effect(() => {
      this.order()
      if (!drawn) return
      const focused = this.page.activeElement as HTMLElement
      if (!untracked(this.list).nativeElement.contains(focused)) return
      this.moving = true
      this.afterRender(() => {
        this.moving = false
        focused.focus({ preventScroll: true })
      })
    })

    // What a move was measured or started on can change under it: the app sets an order, adds or removes a row, or turns
    // one off. A pointer drag then ends with nothing asked, and a picked-up row that cannot move is put down.
    effect(() => {
      const order = this.order()
      const held = this.grab()
      const isOff = (value: string) => this.isItemDisabled(value)
      order.forEach(isOff)
      untracked(() => {
        const { pointerDrag } = this
        if (pointerDrag && (String(order) !== pointerDrag.order || isOff(pointerDrag.value))) {
          this.endPointerDrag()
          if (order.includes(pointerDrag.value)) this.say(this.words().canceled, pointerDrag.label, order, pointerDrag.value)
        }
        if (held && (!order.includes(held.value) || isOff(held.value))) {
          this.putDown()
          if (order.includes(held.value)) this.say(this.words().dropped, held.label, order, held.value)
        }
      })
    })
  }

  private afterRender(run: () => void) {
    afterNextRender(run, { injector: this.injector })
  }
  private rowElement(value: string) {
    return this.list().nativeElement.children[this.order().indexOf(value)] as HTMLElement | undefined
  }
  private isItemDisabled(value: string) {
    return this.disabled() || Boolean(this.byValue().get(value)?.disabled())
  }
  private say(template: string, label: string, order: readonly string[], value: string) {
    this.announcement.set(fillSortableListLabel(template, { label, position: order.indexOf(value) + 1, total: order.length }))
  }

  private agentControl(): AgentControl {
    const order = this.order()
    const labelOf = (value: string) => this.byValue().get(value)?.label() ?? value
    // A person moves only items whose handle is enabled, so disabled items can be passed but keep their order.
    const keepsDisabledOrder = (next: readonly string[]) => {
      const before = order.filter((value) => this.isItemDisabled(value))
      const after = next.filter((value) => this.isItemDisabled(value))
      return before.every((value, index) => after[index] === value)
    }
    const step = (name: unknown, by: -1 | 1) => {
      const key = String(name)
      const value = order.includes(key) ? key : order.find((entry) => labelOf(entry) === key)
      if (value === undefined) throw new Error(`No item ${key}.`)
      if (this.isItemDisabled(value)) throw new Error(`${key} is disabled.`)
      const from = order.indexOf(value)
      const to = from + by
      if (to < 0 || to >= order.length) throw new Error(`${key} is already ${by < 0 ? "first" : "last"}.`)
      this.value.set(moveValue(order, from, to))
    }
    return {
      kind: "sortablelist",
      element: () => this.list().nativeElement,
      state: () => ({
        value: [...order],
        items: order.map((value) => ({ value, label: labelOf(value), disabled: this.isItemDisabled(value) })),
      }),
      actions: this.disabled()
        ? {}
        : {
            moveUp: ({ value }) => step(value, -1),
            moveDown: ({ value }) => step(value, 1),
            setValue: ({ value: next }) => {
              if (!Array.isArray(next)) throw new Error("Give the order as a list of values.")
              const wanted = next.map(String)
              const complete = wanted.length === order.length && new Set(wanted).size === wanted.length && wanted.every((entry) => order.includes(entry))
              if (!complete) throw new Error(`Give each of the ${order.length} values once.`)
              if (!keepsDisabledOrder(wanted)) throw new Error("Disabled items keep their order.")
              this.value.set(wanted)
            },
          },
    }
  }

  // Takes Escape on the handle of the picked up row. Added and removed with the pick up itself, not in an effect:
  // Angular draws on a later frame, and a key can come first.
  private escape: (event: KeyboardEvent) => void = () => {}

  // A dialog around the list hears Escape before the handle does, and closes even when the key was handled. So while a
  // row is picked up, its Escape is taken on the window and goes no further.
  private pickUp(grab: { value: string; label: string; origin: string[]; asked: boolean }, handle: HTMLElement) {
    this.escape = (event) => {
      if (event.key !== "Escape" || event.target !== handle) return
      event.stopPropagation()
      this.keydown(grab.value, grab.label, event)
    }
    window.addEventListener("keydown", this.escape, true)
    this.grab.set(grab)
  }

  private putDown() {
    window.removeEventListener("keydown", this.escape, true)
    this.grab.set(null)
  }

  private endPointerDrag() {
    this.pointerDrag?.stop()
    this.pointerDrag = null
    this.drag.set(null)
  }

  // The dropped row eases from where the finger left it to its new slot. The other rows are already in place: their
  // slide offsets equal the reorder, so only the dragged row moves.
  private glide() {
    const drop = this.settle
    if (!drop) return
    this.settle = null
    const element = this.rowElement(drop.value)
    if (!element) return
    const distance = drop.top - element.getBoundingClientRect().top
    if (Math.abs(distance) < 0.5) return
    // Start where the finger left the row, then let data-settling's translate transition carry it to its slot. Under
    // reduced motion the class adds no transition and the row is simply there.
    element.style.translate = `0 ${distance}px`
    element.getBoundingClientRect()
    element.dataset["settling"] = ""
    element.style.translate = ""
    const done = (event: Event) => {
      // Only the glide ends it: the lift's fill and shadow fade on their own timing.
      if (event.type === "transitionend" && (event as TransitionEvent).propertyName !== "translate") return
      delete element.dataset["settling"]
      element.removeEventListener("transitionend", done)
      element.removeEventListener("transitioncancel", done)
    }
    element.addEventListener("transitionend", done)
    element.addEventListener("transitioncancel", done)
  }

  protected keydown(value: string, label: string, event: KeyboardEvent) {
    // One move at a time: keys wait while a pointer drags.
    if (this.drag()) return
    // The person's own move may scroll to follow the row, so its focus comes back here, ahead of the restore that never
    // scrolls. Any other key leaves focus alone, or Tab could never leave the handle.
    const handle = event.target as HTMLElement
    const follow = () =>
      this.afterRender(() => {
        handle.focus()
        // Focus alone does not scroll to a handle that kept it while other rows moved.
        handle.scrollIntoView?.({ block: "nearest" })
      })
    const order = this.order()
    const index = order.indexOf(value)
    const grab = this.grab()
    const { key } = event
    const toggles = key === " " || key === "Enter"
    if (grab?.value !== value) {
      if (!toggles) return
      event.preventDefault()
      this.pickUp({ value, label, origin: order, asked: false }, handle)
      this.say(this.words().pickedUp, label, order, value)
      return
    }
    const last = order.length - 1
    const to =
      key === "ArrowDown" || key === "ArrowRight"
        ? Math.min(index + 1, last)
        : key === "ArrowUp" || key === "ArrowLeft"
          ? Math.max(index - 1, 0)
          : key === "Home"
            ? 0
            : key === "End"
              ? last
              : null
    if (to !== null) {
      event.preventDefault()
      if (to === index) return
      const next = moveValue(order, index, to)
      this.grab.set({ ...grab, asked: true })
      follow()
      this.value.set(next)
      this.say(this.words().moved, label, next, value)
    } else if (toggles) {
      event.preventDefault()
      this.putDown()
      this.say(this.words().dropped, label, order, value)
    } else if (key === "Escape") {
      event.preventDefault()
      const next = grab.asked ? putBack(order, grab.origin, value) : order
      this.putDown()
      if (grab.asked) {
        follow()
        this.value.set(next)
      }
      this.say(this.words().canceled, label, next, value)
    }
  }

  // Focus leaving a picked-up handle drops it where it is.
  protected blur(value: string, label: string) {
    if (untracked(this.grab)?.value !== value || this.moving) return
    this.putDown()
    const order = untracked(this.order)
    // A removed row's handle blurs too, and it has no position to announce.
    if (order.includes(value)) this.say(untracked(this.words).dropped, label, order, value)
  }

  // Pointer reordering: the rows are measured when a drag starts, the pointer is followed, and the order changes when it lifts.
  protected pointerdown(value: string, label: string, event: PointerEvent) {
    const handle = event.currentTarget as HTMLButtonElement
    // A disabled button still gets pointer events. A second finger must not start a drag over the one that is running.
    if (event.button !== 0 || handle.disabled || this.grab() || this.pointerDrag) return
    const order = this.order()
    const from = order.indexOf(value)
    const elements = Array.from(this.list().nativeElement.children) as HTMLElement[]
    if (elements.length !== order.length) return
    const boxes = elements.map((element) => element.getBoundingClientRect())
    const centers = boxes.map((box) => box.top + box.height / 2)
    const gap = boxes.length > 1 ? Math.max(boxes[1].top - (boxes[0].top + boxes[0].height), 0) : 0
    this.shift = boxes[from].height + gap
    const targetFor = (delta: number) => sortableReorderTarget(centers, from, centers[from] + delta)
    const startY = event.clientY
    const { pointerId } = event
    try {
      handle.setPointerCapture?.(pointerId)
    } catch {
      // A pointer that is no longer active, as in a synthetic event, cannot be captured; the listeners still follow it.
    }
    const move = (pointer: PointerEvent) => {
      if (pointer.pointerId !== pointerId) return
      const delta = pointer.clientY - startY
      this.drag.set({ from, to: targetFor(delta), delta })
    }
    const finish = (canceled: boolean, to = from) => {
      const dropped = this.rowElement(value)
      if (dropped) this.settle = { value, top: dropped.getBoundingClientRect().top }
      this.endPointerDrag()
      const next = to === from ? order : moveValue(order, from, to)
      if (to !== from) this.value.set(next)
      this.afterRender(() => this.glide())
      this.say(canceled ? this.words().canceled : this.words().dropped, label, next, value)
    }
    const up = (pointer: PointerEvent) => {
      if (pointer.pointerId === pointerId) finish(false, targetFor(pointer.clientY - startY))
    }
    const cancel = (pointer: PointerEvent) => {
      if (pointer.pointerId === pointerId) finish(true)
    }
    // On the window and before anything else: focus may be anywhere, and a dialog around the list must not close.
    const escape = (keyboard: KeyboardEvent) => {
      if (keyboard.key !== "Escape") return
      keyboard.preventDefault()
      keyboard.stopPropagation()
      finish(true)
    }
    handle.addEventListener("pointermove", move)
    handle.addEventListener("pointerup", up)
    handle.addEventListener("pointercancel", cancel)
    window.addEventListener("keydown", escape, true)
    const stop = () => {
      handle.removeEventListener("pointermove", move)
      handle.removeEventListener("pointerup", up)
      handle.removeEventListener("pointercancel", cancel)
      window.removeEventListener("keydown", escape, true)
    }
    this.pointerDrag = { value, label, order: String(order), stop }
    // A row still gliding from the last drop stops gliding, so it follows the pointer with no lag.
    for (const element of elements) delete element.dataset["settling"]
    this.drag.set({ from, to: from, delta: 0 })
    this.say(this.words().pickedUp, label, order, value)
  }
}
