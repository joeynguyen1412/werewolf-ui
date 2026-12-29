import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, Directive, ElementRef, afterNextRender, booleanAttribute, computed, inject, input, linkedSignal, numberAttribute, output, signal } from "@angular/core"
import IconGripHorizontal from "@tabler/icons-angular/icons/IconGripHorizontal"
import IconGripVertical from "@tabler/icons-angular/icons/IconGripVertical"

import { Collection } from "@/registry/werewolf/angular/lib/collection"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { StyledPart, listenAfterApp } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

type Orientation = "horizontal" | "vertical"

// Token bindings mirror components/resizable-panels.spec.json. Panels share the group along one axis. Between two
// panels a 1px line moves them: it darkens on hover and takes the focus color while it moves. Its hit area is
// size-target-min wide, so the thin line is easy to grab.
export const resizableGroupClassName = "flex size-full min-h-0 min-w-0 font-sans data-[orientation=vertical]:flex-col has-data-dragging:select-none"

export const resizablePanelClassName = "min-h-0 min-w-0 overflow-auto"

export const resizableHandleClassName = [
  "relative flex shrink-0 items-center justify-center border-border outline-hidden",
  "transition-[border-color] duration-fast ease-standard",
  "hover:border-border-control focus-visible:focus-ring data-dragging:border-focus-ring",
  "before:absolute before:top-1/2 before:left-1/2 before:-translate-1/2",
].join(" ")

export const resizableHandleOrientationClassNames: Record<Orientation, string> = {
  horizontal: "w-0 cursor-col-resize self-stretch border-s before:h-full before:min-w-(--size-target-min)",
  vertical: "h-0 cursor-row-resize border-t before:w-full before:min-h-(--size-target-min)",
}

export const resizableGripClassName =
  "relative z-sticky flex items-center justify-center rounded-inner border border-border bg-background-raised [&_svg]:text-icon-secondary"

export const resizableGripSizeClassNames: Record<Orientation, string> = { horizontal: "h-6 w-4", vertical: "h-4 w-6" }

export const RESIZABLE_DEFAULT_MIN = 10

export const RESIZABLE_DEFAULT_MAX = 90

export type ResizablePanelConfig = { id: string; minSize: number; maxSize: number }

/** Sizes that add up to 100: given sizes first, the rest shared by the panels without one. */
export function initialSizes(defaults: (number | undefined)[]): number[] {
  const given = defaults.reduce<number>((sum, size) => sum + (size ?? 0), 0)
  const open = defaults.filter((size) => size === undefined).length
  const share = open ? Math.max(100 - given, 0) / open : 0
  const sizes = defaults.map((size) => size ?? share)
  const total = sizes.reduce((sum, size) => sum + size, 0) || 1
  return sizes.map((size) => (size / total) * 100)
}

/** Moves the line between panel `index` and the next one so the first is `target` percent, within both limits. */
export function resizePair(sizes: readonly number[], index: number, target: number, panels: readonly ResizablePanelConfig[]): number[] {
  const pair = sizes[index] + sizes[index + 1]
  const low = Math.max(panels[index].minSize, pair - panels[index + 1].maxSize)
  const high = Math.min(panels[index].maxSize, pair - panels[index + 1].minSize)
  const first = Math.min(Math.max(target, low), high)
  const next = [...sizes]
  next[index] = first
  next[index + 1] = pair - first
  return next
}

/** The percent an arrow, Home or End key moves a handle to, or null for any other key. */
export function resizableKeyTarget(
  value: number,
  key: string,
  { min, max, step, orientation, dir }: { min: number; max: number; step: number; orientation: Orientation; dir: "ltr" | "rtl" },
): number | null {
  const clamp = (next: number) => Math.min(Math.max(next, min), max)
  if (key === "Home") return min
  if (key === "End") return max
  const horizontal = orientation === "horizontal"
  const sign =
    !horizontal && key === "ArrowDown"
      ? 1
      : !horizontal && key === "ArrowUp"
        ? -1
        : horizontal && key === "ArrowRight"
          ? dir === "rtl" ? -1 : 1
          : horizontal && key === "ArrowLeft"
            ? dir === "rtl" ? 1 : -1
            : null
  return sign === null ? null : clamp(value + sign * step)
}

const isBefore = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

function useGroup() {
  const group = inject(ResizablePanelGroup, { optional: true })
  if (!group) throw new Error("ResizablePanel and ResizableHandle must be used inside ResizablePanelGroup")
  return group
}

/** Panels a person resizes, with a handle between each two: `<div wwResizablePanelGroup>`. */
@Directive({ selector: "[wwResizablePanelGroup]", host: { "data-slot": "resizable-panel-group", "[attr.data-orientation]": "orientation()" } })
export class ResizablePanelGroup extends StyledPart {
  /** horizontal: panels side by side. vertical: panels stacked. */
  readonly orientation = input<Orientation>("horizontal")
  /** Percent a handle moves for each arrow key press. Default 5. */
  readonly keyboardStep = input(5, { transform: numberAttribute })
  /** The sizes in percent, once a drag ends or a key moves a handle. */
  readonly layout = output<number[]>()
  protected readonly base = resizableGroupClassName

  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  readonly panels = new Collection<ResizablePanel>()
  readonly limits = computed(() => this.panels.items().map((panel): ResizablePanelConfig => ({ id: panel.id(), minSize: panel.minSize(), maxSize: panel.maxSize() })))
  // A panel that joins or leaves starts the sizes over.
  readonly sizes = linkedSignal(() => initialSizes(this.panels.items().map((panel) => panel.defaultSize())))

  resize(index: number, target: number) {
    this.sizes.set(resizePair(this.sizes(), index, target, this.limits()))
  }
  commit() {
    this.layout.emit([...this.sizes()])
  }
}

/** Panels grow by their share of the space the handles leave. */
@Directive({
  selector: "[wwResizablePanel]",
  host: { "data-slot": "resizable-panel", "[id]": "id()", "[style.flex-grow]": "size()", "[style.flex-shrink]": "1", "[style.flex-basis]": "'0'" },
})
export class ResizablePanel extends StyledPart {
  /** Starting size in percent of the group. Panels without one share what is left. */
  readonly defaultSize = input<number | undefined, unknown>(undefined, { transform: (size) => (size === undefined ? undefined : numberAttribute(size)) })
  /** Smallest size in percent. Default 10. */
  readonly minSize = input(RESIZABLE_DEFAULT_MIN, { transform: numberAttribute })
  /** Largest size in percent. Default 90. */
  readonly maxSize = input(RESIZABLE_DEFAULT_MAX, { transform: numberAttribute })
  private readonly generatedId = useId("panel")
  readonly idInput = input<string>(undefined, { alias: "id" })
  readonly id = computed(() => this.idInput() ?? this.generatedId)
  protected readonly base = resizablePanelClassName

  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  private readonly group = useGroup()
  protected readonly size = computed(() => this.group.sizes()[this.group.panels.items().indexOf(this)] ?? 0)

  constructor() {
    super()
    this.group.panels.join(this)
  }
}

/** The line between two panels: it resizes the one before it and the one after. */
@Component({
  selector: "[wwResizableHandle]",
  imports: [Icon],
  template: `
    @if (withHandle()) {
      <span data-slot="resizable-grip" aria-hidden="true" [class]="gripClasses()"><svg [wwIcon]="horizontal() ? IconGripVertical : IconGripHorizontal" size="16"></svg></span>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "data-slot": "resizable-handle",
    role: "separator",
    tabindex: "0",
    "[attr.aria-label]": "label()",
    "[attr.aria-controls]": "panel()?.id ?? null",
    "[attr.aria-orientation]": "horizontal() ? 'vertical' : 'horizontal'",
    "[attr.aria-valuenow]": "next() ? round(size()) : null",
    "[attr.aria-valuemin]": "next() ? round(min()) : null",
    "[attr.aria-valuemax]": "next() ? round(max()) : null",
    "[attr.data-dragging]": "dragging() || null",
  },
})
export class ResizableHandle extends StyledPart {
  /** Names the handle for screen readers: "Resize sidebar". */
  readonly label = input.required<string>()
  /** Shows a small grip on the line, for a handle that is hard to find. */
  readonly withHandle = input(false, { transform: booleanAttribute })
  protected readonly base = () => [resizableHandleClassName, resizableHandleOrientationClassNames[this.group.orientation()], "touch-none"]

  private readonly group = useGroup()
  private readonly page = inject(DOCUMENT)
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  // How many panels stand before the handle: those made before it, until the page can tell.
  private readonly made = this.group.panels.items().length
  private readonly placed = signal(false)
  private readonly index = computed(() => (this.placed() ? this.group.panels.items().filter((panel) => isBefore(panel.element, this.element)).length : this.made) - 1)

  protected readonly horizontal = computed(() => this.group.orientation() === "horizontal")
  protected readonly panel = computed(() => this.group.limits()[this.index()] as ResizablePanelConfig | undefined)
  // The next panel is made after the handle.
  protected readonly next = computed(() => this.group.limits()[this.index() + 1] as ResizablePanelConfig | undefined)
  protected readonly size = computed(() => this.group.sizes()[this.index()] ?? 50)
  private readonly pair = computed(() => this.size() + (this.group.sizes()[this.index() + 1] ?? 50))
  protected readonly min = computed(() => Math.max(this.panel()?.minSize ?? 0, this.pair() - (this.next()?.maxSize ?? 100)))
  protected readonly max = computed(() => Math.min(this.panel()?.maxSize ?? 100, this.pair() - (this.next()?.minSize ?? 0)))
  protected readonly dragging = signal(false)
  private stopDrag: (() => void) | null = null

  protected readonly gripClasses = computed(() => cn(resizableGripClassName, resizableGripSizeClassNames[this.group.orientation()]))
  protected readonly round = Math.round
  protected readonly IconGripHorizontal = IconGripHorizontal
  protected readonly IconGripVertical = IconGripVertical

  constructor() {
    super()
    listenAfterApp("keydown", (event) => this.keydown(event))
    listenAfterApp("pointerdown", (event) => this.pointerdown(event))
    afterNextRender(() => {
      this.placed.set(true)
      if (!this.panel() || !this.next()) throw new Error("ResizableHandle must sit between two ResizablePanels")
    })
    inject(DestroyRef).onDestroy(() => this.stopDrag?.())
  }

  private rtl() {
    return this.horizontal() && getComputedStyle(this.element).direction === "rtl"
  }

  private keydown(event: KeyboardEvent) {
    const target = resizableKeyTarget(this.size(), event.key, {
      min: this.min(),
      max: this.max(),
      step: this.group.keyboardStep(),
      orientation: this.group.orientation(),
      dir: this.rtl() ? "rtl" : "ltr",
    })
    if (target === null) return
    event.preventDefault()
    this.group.resize(this.index(), target)
    this.group.commit()
  }

  // The line takes the focus color from data-dragging while it moves, not a focus ring.
  private pointerdown(event: PointerEvent) {
    if (event.defaultPrevented || event.button !== 0 || this.stopDrag) return
    const box = this.group.element.getBoundingClientRect()
    const horizontal = this.horizontal()
    const perPixel = ((this.rtl() ? -1 : 1) * 100) / ((horizontal ? box.width : box.height) || 1)
    const { pointerId, clientX, clientY } = event
    const start = this.size()
    this.dragging.set(true)
    try {
      this.element.setPointerCapture?.(pointerId)
    } catch {
      // A pointer made by a script has no id to capture.
    }
    const listening = new AbortController()
    this.stopDrag = () => {
      listening.abort()
      this.stopDrag = null
    }
    const move = (pointer: PointerEvent) => {
      if (pointer.pointerId !== pointerId) return
      const moved = horizontal ? pointer.clientX - clientX : pointer.clientY - clientY
      this.group.resize(this.index(), Math.min(Math.max(start + moved * perPixel, this.min()), this.max()))
    }
    const end = (pointer?: PointerEvent) => {
      if (pointer && pointer.pointerId !== pointerId) return
      this.stopDrag?.()
      try {
        this.element.releasePointerCapture?.(pointerId)
      } catch {
        // Already released when capture was lost or synthetic.
      }
      this.dragging.set(false)
      this.group.commit()
    }
    const options = { signal: listening.signal }
    const view = this.page.defaultView
    view?.addEventListener("pointermove", move, options)
    view?.addEventListener("pointerup", end, options)
    view?.addEventListener("pointercancel", end, options)
    this.element.addEventListener("lostpointercapture", end, options)
  }
}
