import { DOCUMENT, isPlatformBrowser } from "@angular/common"
import { DestroyRef, Directive, ElementRef, InjectionToken, Injectable, PLATFORM_ID, TemplateRef, ViewContainerRef, afterNextRender, afterRenderEffect, effect, inject, untracked, type EmbeddedViewRef, type Signal } from "@angular/core"
import { autoUpdate, computePosition, flip, hide, limitShift, offset, shift, size, type ReferenceElement } from "@floating-ui/dom"

import { afterExit } from "@/registry/werewolf/angular/lib/presence"

/** What an overlay's root (Dialog, Popover, Select) provides for the Portal of its content. */
export type OverlayRoot = { readonly open: Signal<boolean> }
export const OVERLAY_ROOT = new InjectionToken<OverlayRoot>("werewolf-overlay-root")

/**
 * Draws an overlay's content at the end of the page while the overlay is open, and keeps it until its exit animation
 * ends: `<ww-dialog-content *wwPortal>`. What is inside is made when the overlay opens and gone once it has closed, so a
 * form in a dialog starts fresh each time. The server draws nothing here.
 */
@Directive({ selector: "[wwPortal]" })
export class Portal {
  private readonly template = inject<TemplateRef<unknown>>(TemplateRef)
  private readonly container = inject(ViewContainerRef)
  private readonly document = inject(DOCUMENT)
  private readonly root = inject(OVERLAY_ROOT)
  private view: EmbeddedViewRef<unknown> | null = null

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return
    effect(() => {
      if (this.root.open()) untracked(() => this.show())
    })
    afterRenderEffect((onCleanup) => {
      if (this.root.open() || !this.view) return
      const elements = this.view.rootNodes.flatMap((node) => (node instanceof HTMLElement ? [node, ...Array.from(node.children)] : [])) as HTMLElement[]
      onCleanup(afterExit(elements, () => this.hide()))
    })
    inject(DestroyRef).onDestroy(() => this.hide())
  }

  private show() {
    if (this.view) return
    this.view = this.container.createEmbeddedView(this.template)
    this.document.body.append(...this.view.rootNodes)
  }

  private hide() {
    this.view?.destroy()
    this.view = null
  }
}

export type Side = "top" | "right" | "bottom" | "left"
export type Align = "start" | "center" | "end"

export type FloatingOptions = {
  /** What the layer opens next to: the trigger, or a point (the pointer, for a ContextMenu). */
  anchor: () => ReferenceElement | null | undefined
  /** The layer. Its parent is the box that moves, so the layer itself can scale and fade. */
  content: () => HTMLElement
  side: () => Side
  align: () => Align
  sideOffset?: () => number
  alignOffset?: () => number
  collisionPadding?: () => number
  avoidCollisions?: () => boolean
  /** Runs each time the layer has been placed. */
  placed?: () => void
}

/**
 * Keeps a layer next to its anchor: it flips to the other side when there is no room, shifts to stay on the page and
 * follows scrolling and resizing. The layer gets `data-side` and `data-align` for where it ended up, and the sizes it can
 * use as `--ww-available-width`, `--ww-available-height`, `--ww-anchor-width` and `--ww-anchor-height`.
 */
export function useFloating(options: FloatingOptions) {
  afterRenderEffect((onCleanup) => {
    const anchor = options.anchor()
    const layer = options.content()
    const box = layer.parentElement
    if (!anchor || !box) return
    const side = options.side()
    const align = options.align()
    const padding = options.collisionPadding?.() ?? 0
    const avoid = options.avoidCollisions?.() ?? true
    const sideOffset = options.sideOffset?.() ?? 0
    const alignOffset = options.alignOffset?.() ?? 0
    Object.assign(box.style, { position: "fixed", left: "0", top: "0", minWidth: "max-content", zIndex: getComputedStyle(layer).zIndex })

    const place = async () => {
      const position = await computePosition(anchor, box, {
        strategy: "fixed",
        placement: align === "center" ? side : `${side}-${align}`,
        middleware: [
          offset({ mainAxis: sideOffset, alignmentAxis: alignOffset }),
          avoid && shift({ mainAxis: true, crossAxis: false, padding, limiter: limitShift() }),
          avoid && flip({ padding }),
          size({
            padding,
            apply({ availableWidth, availableHeight, rects }) {
              const sizes = { "available-width": availableWidth, "available-height": availableHeight, "anchor-width": rects.reference.width, "anchor-height": rects.reference.height }
              for (const [name, value] of Object.entries(sizes)) box.style.setProperty(`--ww-${name}`, `${value}px`)
            },
          }),
          hide({ strategy: "referenceHidden", padding }),
        ],
      })
      if (!box.isConnected) return
      const [placedSide, placedAlign = "center"] = position.placement.split("-")
      layer.dataset["side"] = placedSide
      layer.dataset["align"] = placedAlign
      const hidden = position.middlewareData.hide?.referenceHidden
      Object.assign(box.style, {
        transform: `translate(${Math.round(position.x)}px, ${Math.round(position.y)}px)`,
        visibility: hidden ? "hidden" : "",
        pointerEvents: hidden ? "none" : "",
      })
      options.placed?.()
    }
    onCleanup(autoUpdate(anchor, box, place))
  })
}

/** An event an overlay sends before it acts. `preventDefault()` on it keeps the overlay as it is. */
export type OverlayEvent<T extends Event = Event> = { readonly event: T; readonly defaultPrevented: boolean; preventDefault: () => void }

type LayerOptions = {
  /** A modal layer takes the pointer from the rest of the page. */
  modal?: () => boolean
  escape?: (event: KeyboardEvent) => void
  outside?: (event: PointerEvent | FocusEvent) => void
}

const layers = new Set<Layer>()
const branches = new Set<HTMLElement>()
let bodyPointerEvents: string | null = null

/** Where the last modal layer sits among the open ones, or -1. What is under it is out of reach. */
const topModal = (all: Layer[]) => all.reduce((top, layer, index) => (layer.modal ? index : top), -1)

function updatePointerEvents(page: Document) {
  const all = [...layers]
  const top = topModal(all)
  const { style } = page.body
  if (top >= 0 && bodyPointerEvents === null) {
    bodyPointerEvents = style.pointerEvents
    style.pointerEvents = "none"
  } else if (top < 0 && bodyPointerEvents !== null) {
    style.pointerEvents = bodyPointerEvents
    bodyPointerEvents = null
  }
  all.forEach((layer, index) => (layer.element.style.pointerEvents = top < 0 ? "" : index >= top ? "auto" : "none"))
}

/** Keeps the part that a press or focus lands in from counting as outside every overlay, as the toasts are. */
export function useBranch(element: () => HTMLElement | undefined) {
  const destroyRef = inject(DestroyRef)
  afterNextRender(() => {
    const branch = element()
    if (!branch) return
    branches.add(branch)
    destroyRef.onDestroy(() => branches.delete(branch))
  })
}

/**
 * One open overlay. The last one opened hears Escape first; a press or focus outside one reaches it, unless it lands in an
 * overlay opened from inside it. Provided by each overlay's content, so nested ones find the layer around them.
 */
@Injectable()
export class Layer {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  modal = false
  private readonly parent = inject(Layer, { optional: true, skipSelf: true })
  private readonly destroyRef = inject(DestroyRef)
  private readonly document = inject(DOCUMENT)

  /** True for a node in this layer or in an overlay opened from inside it. */
  contains(node: Node | null): boolean {
    return this.element.contains(node) || [...layers].some((layer) => layer !== this && layer.isInside(this) && layer.element.contains(node))
  }

  private isInside(other: Layer): boolean {
    return this.parent !== null && (this.parent === other || this.parent.isInside(other))
  }

  /** Starts listening once the layer is on the page. Call it in a constructor. */
  listen({ modal = () => false, escape, outside }: LayerOptions) {
    const page = this.document
    afterNextRender(() => {
      this.modal = modal()
      layers.add(this)
      updatePointerEvents(page)

      const isOutside = (target: EventTarget | null) =>
        target instanceof Node && target.isConnected && !this.contains(target) && ![...branches].some((branch) => branch.contains(target))
      const reachable = () => {
        const all = [...layers]
        return all.indexOf(this) >= topModal(all)
      }
      const keydown = (event: KeyboardEvent) => {
        if (event.key === "Escape" && !event.isComposing && [...layers].at(-1) === this) escape?.(event)
      }
      let touch: ((event: MouseEvent) => void) | null = null
      const dropTouch = () => {
        if (touch) page.removeEventListener("click", touch)
        touch = null
      }
      const pointerdown = (event: PointerEvent) => {
        dropTouch()
        if (!isOutside(event.target) || !reachable()) return
        // A finger that lands outside may be starting a scroll: only a tap counts, and the browser says so with a click.
        if (event.pointerType === "touch") {
          touch = () => outside?.(event)
          page.addEventListener("click", touch, { once: true })
        } else outside?.(event)
      }
      const focusin = (event: FocusEvent) => {
        if (isOutside(event.target)) outside?.(event)
      }
      page.addEventListener("keydown", keydown, { capture: true })
      page.addEventListener("focusin", focusin)
      // The press that opened the layer is still on its way up the page.
      const timer = setTimeout(() => page.addEventListener("pointerdown", pointerdown))
      this.destroyRef.onDestroy(() => {
        clearTimeout(timer)
        dropTouch()
        page.removeEventListener("keydown", keydown, { capture: true })
        page.removeEventListener("focusin", focusin)
        page.removeEventListener("pointerdown", pointerdown)
        layers.delete(this)
        updatePointerEvents(page)
      })
    })
  }
}

const TABBABLE = "a[href], area[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable]:not([contenteditable=false]), [tabindex]"

/** The elements Tab stops at inside a container, in page order. */
export function tabbable(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(TABBABLE)).filter((element) => {
    if (element.tabIndex < 0 || (element as HTMLInputElement).disabled || (element as HTMLInputElement).type === "hidden") return false
    if (element.closest("[inert], [hidden]")) return false
    for (let node: HTMLElement | null = element; node && node !== container; node = node.parentElement) {
      const { display, visibility } = getComputedStyle(node)
      if (display === "none" || visibility === "hidden") return false
    }
    return true
  })
}

type FocusScopeOptions = {
  /** Keeps focus inside: a modal layer. */
  trapped?: () => boolean
  /** Before the first element takes focus. preventDefault() leaves focus to you. */
  onOpen?: (event: Event) => void
  /** Before focus goes back to where it was. preventDefault() leaves focus to you. */
  onClose?: (event: Event) => void
}

const scopes: { paused: boolean }[] = []

/**
 * Moves focus into a layer when it opens, keeps Tab going round inside it, and gives focus back when it closes. With
 * `trapped`, focus that lands elsewhere comes back in. Call it in the content's constructor, next to `layer.listen`.
 */
export function useFocusScope(layer: Layer, content: () => HTMLElement, { trapped = () => false, onOpen, onClose }: FocusScopeOptions = {}) {
  const page = inject(DOCUMENT)
  const destroyRef = inject(DestroyRef)
  afterNextRender(() => {
    const element = content()
    const scope = { paused: false }
    for (const other of scopes) other.paused = true
    scopes.push(scope)
    const before = page.activeElement as HTMLElement | null
    let last: HTMLElement | null = null

    if (!element.contains(before)) {
      const event = new Event("openautofocus", { cancelable: true })
      onOpen?.(event)
      if (!event.defaultPrevented) {
        for (const candidate of tabbable(element).filter((item) => item.tagName !== "A")) {
          candidate.focus({ preventScroll: true })
          if (candidate instanceof HTMLInputElement) candidate.select()
          if (page.activeElement !== before) break
        }
        if (page.activeElement === before) element.focus({ preventScroll: true })
      }
    }

    const keydown = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey || scope.paused) return
      const items = tabbable(element)
      const active = page.activeElement
      if (!items.length) {
        if (active === element) event.preventDefault()
        return
      }
      const from = event.shiftKey ? items[0] : items[items.length - 1]
      if (active !== from && !(event.shiftKey && active === element)) return
      event.preventDefault()
      ;(event.shiftKey ? items[items.length - 1] : items[0]).focus({ preventScroll: true })
    }
    const focusin = (event: FocusEvent) => {
      if (!trapped() || scope.paused) return
      const target = event.target as HTMLElement
      if (layer.contains(target) || [...branches].some((branch) => branch.contains(target))) last = target
      else (last ?? element).focus({ preventScroll: true })
    }
    // The focused element was taken off the page: focus falls to the body, so the layer takes it.
    const observer = new MutationObserver((records) => {
      if (trapped() && !scope.paused && page.activeElement === page.body && records.some((record) => record.removedNodes.length)) element.focus({ preventScroll: true })
    })
    element.addEventListener("keydown", keydown)
    page.addEventListener("focusin", focusin)
    observer.observe(element, { childList: true, subtree: true })

    destroyRef.onDestroy(() => {
      element.removeEventListener("keydown", keydown)
      page.removeEventListener("focusin", focusin)
      observer.disconnect()
      scopes.splice(scopes.indexOf(scope), 1)
      const outer = scopes.at(-1)
      if (outer) outer.paused = false
      setTimeout(() => {
        const event = new Event("closeautofocus", { cancelable: true })
        onClose?.(event)
        if (!event.defaultPrevented) (before?.isConnected ? before : page.body).focus({ preventScroll: true })
      })
    })
  })
}

let locks = 0
let restore = () => {}
const hiddenCounts = new WeakMap<Element, number>()

/**
 * What a modal layer does to the page behind it: it stops scrolling, without a jump where the scrollbar was, and is hidden
 * from assistive tech. Both go back once the last modal layer has closed.
 */
export function useModalPage(content: () => HTMLElement, modal: () => boolean) {
  const page = inject(DOCUMENT)
  const destroyRef = inject(DestroyRef)
  afterNextRender(() => {
    if (!modal()) return
    const { style } = page.body
    if (locks++ === 0) {
      const bar = (page.defaultView?.innerWidth ?? 0) - page.documentElement.clientWidth
      const before = { overflow: style.overflow, marginRight: style.marginRight }
      style.overflow = "hidden"
      if (bar > 0) style.marginRight = `calc(${before.marginRight || "0px"} + ${bar}px)`
      restore = () => Object.assign(style, before)
    }

    // Live regions stay heard, so what holds one is opened up instead of hidden.
    const keep = [content(), ...Array.from(page.body.querySelectorAll("[aria-live], script"))]
    const hidden: Element[] = []
    const hideAround = (parent: Element) => {
      for (const child of Array.from(parent.children)) {
        if (keep.includes(child)) continue
        if (keep.some((kept) => child.contains(kept))) {
          hideAround(child)
          continue
        }
        const count = hiddenCounts.get(child) ?? 0
        if (!count && child.getAttribute("aria-hidden") === "true") continue
        hiddenCounts.set(child, count + 1)
        child.setAttribute("aria-hidden", "true")
        hidden.push(child)
      }
    }
    hideAround(page.body)

    destroyRef.onDestroy(() => {
      if (--locks === 0) restore()
      for (const element of hidden) {
        const count = (hiddenCounts.get(element) ?? 1) - 1
        hiddenCounts.set(element, count)
        if (!count) element.removeAttribute("aria-hidden")
      }
    })
  })
}

type Point = { x: number; y: number }

const turn = (a: Point, b: Point, c: Point) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)

/**
 * True while the pointer is on its way from where it left a trigger to the layer that trigger opened: inside the shape
 * between that point and the layer's box. The layer stays open for it, even across a gap or a neighbour.
 */
export function isOnTheWay(point: Point, from: Point, box: DOMRect): boolean {
  const slack = 5
  const corners = [
    ...[-slack, slack].flatMap((dx) => [-slack, slack].map((dy) => ({ x: from.x + dx, y: from.y + dy }))),
    { x: box.left, y: box.top },
    { x: box.right, y: box.top },
    { x: box.right, y: box.bottom },
    { x: box.left, y: box.bottom },
  ].sort((a, b) => a.x - b.x || a.y - b.y)
  const half = (points: Point[]) => {
    const edge: Point[] = []
    for (const next of points) {
      while (edge.length > 1 && turn(edge[edge.length - 2], edge[edge.length - 1], next) <= 0) edge.pop()
      edge.push(next)
    }
    return edge.slice(0, -1)
  }
  const hull = [...half(corners), ...half([...corners].reverse())]
  return hull.every((corner, index) => turn(corner, hull[(index + 1) % hull.length], point) >= 0)
}
