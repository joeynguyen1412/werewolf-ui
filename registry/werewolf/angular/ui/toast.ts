import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, Directive, ElementRef, Injector, TemplateRef, afterNextRender, afterRenderEffect, booleanAttribute, computed, contentChild, effect, inject, input, model, numberAttribute, output, signal, untracked, viewChild, viewChildren } from "@angular/core"
import IconX from "@tabler/icons-angular/icons/IconX"
import IconAlertCircle from "@tabler/icons-angular/icons/IconAlertCircle"
import IconAlertTriangle from "@tabler/icons-angular/icons/IconAlertTriangle"
import IconCircleCheck from "@tabler/icons-angular/icons/IconCircleCheck"
import IconInfoCircle from "@tabler/icons-angular/icons/IconInfoCircle"
import { cva, type VariantProps } from "class-variance-authority"

import { useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useBranch } from "@/registry/werewolf/angular/lib/overlay"
import { Part, Rest, listenAfterApp, useSlot } from "@/registry/werewolf/angular/lib/part"
import { usePresence } from "@/registry/werewolf/angular/lib/presence"
import { BUTTON_GROUP } from "@/registry/werewolf/angular/ui/button"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/toast.spec.json. A short message about something the user just did, on the raised
// surface with a border and a medium shadow, stacked in a corner or at the top or bottom center of the screen. A status
// shows as an icon in its text color; the surface stays neutral.
export type ToastPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right"

export const TOAST_POSITIONS: readonly ToastPosition[] = ["top-left", "top-center", "top-right", "bottom-left", "bottom-center", "bottom-right"]

export const toastViewportBaseClassName = "pointer-events-none fixed z-toast flex max-h-dvh w-full max-w-panel-md flex-col gap-sm p-lg outline-hidden"

const safeBottom = "pb-[calc(var(--spacing-lg)+var(--spacing-safe-bottom))]"

const safeTop = "pt-[calc(var(--spacing-lg)+var(--spacing-safe-top))]"

const safeSides = "pl-[calc(var(--spacing-lg)+var(--spacing-safe-left))] pr-[calc(var(--spacing-lg)+var(--spacing-safe-right))]"

export const toastViewportPositionClassNames: Record<ToastPosition, string> = {
  "bottom-right": `end-0 bottom-0 ${safeBottom} ${safeSides}`,
  "bottom-left": `start-0 bottom-0 ${safeBottom} ${safeSides}`,
  "bottom-center": `inset-x-0 bottom-0 mx-auto ${safeBottom} ${safeSides}`,
  "top-right": `end-0 top-0 ${safeTop} ${safeSides}`,
  "top-left": `start-0 top-0 ${safeTop} ${safeSides}`,
  "top-center": `inset-x-0 top-0 mx-auto ${safeTop} ${safeSides}`,
}

export const toastViewportClassName = `${toastViewportBaseClassName} ${toastViewportPositionClassNames["bottom-right"]}`

// A toast rises in from the edge it sits on and leaves the way a swipe dismisses it: sideways in a corner, back to the
// edge at the center. Written out in full so Tailwind finds each class.
export const toastMotionClassNames: Record<ToastPosition, string> = {
  "bottom-right": "motion-safe:starting:translate-y-full data-[state=closed]:animate-exit-slide-right",
  "bottom-left": "motion-safe:starting:translate-y-full data-[state=closed]:animate-exit-slide-left",
  "bottom-center": "motion-safe:starting:translate-y-full data-[state=closed]:animate-exit-slide-bottom",
  "top-right": "motion-safe:starting:-translate-y-full data-[state=closed]:animate-exit-slide-right",
  "top-left": "motion-safe:starting:-translate-y-full data-[state=closed]:animate-exit-slide-left",
  "top-center": "motion-safe:starting:-translate-y-full data-[state=closed]:animate-exit-slide-top",
}

export const SWIPE_DIRECTIONS = {
  "bottom-right": "right",
  "top-right": "right",
  "bottom-left": "left",
  "top-left": "left",
  "bottom-center": "down",
  "top-center": "up",
} as const satisfies Record<ToastPosition, "right" | "left" | "up" | "down">

export const toastBaseClassName = [
  // Icon, text and buttons share the toast's horizontal center line. With a description the icon stays level with the
  // title instead.
  "pointer-events-auto relative flex w-full items-center has-data-[slot=toast-description]:items-start gap-md",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] px-lg py-md font-sans text-text-primary shadow-med",
  // Rises in from its edge on open, only when the user allows motion; otherwise it fades in. While swiped it follows the
  // finger with no transition, and a swipe let go too early springs back.
  // In a stack the toasts also slide and shrink as they move back and forward; under reduced motion they jump instead.
  "transition-[opacity] duration-medium ease-enter motion-safe:transition-[translate,scale,opacity]",
  "starting:opacity-0",
  "data-[swipe=move]:transition-none",
  // A spread stack bridges the gap to the next toast, so the pointer can cross it without collapsing the stack.
  "data-stack-behind:after:absolute data-stack-behind:after:inset-x-0 data-stack-behind:after:top-full data-stack-behind:after:h-(--spacing-md)",
  "in-data-[position^=top]:data-stack-behind:after:top-auto in-data-[position^=top]:data-stack-behind:after:bottom-full",
].join(" ")

export const toastClassName = `${toastBaseClassName} ${toastMotionClassNames["bottom-right"]}`

// Stack mode: every toast sits in the same grid cell at the edge of the Toaster, the newest in front. Each older one
// shrinks from the edge it hangs on and peeks out beyond the one in front of it.
export const toastStackClassName = "grid items-end *:*:col-start-1 *:*:row-start-1 *:*:origin-top"

export const toastStackTopClassName = "grid items-start *:*:col-start-1 *:*:row-start-1 *:*:origin-bottom"

// The status icon sits in a box one title line tall, so it lines up with the first line however the text wraps.
const toastIconCva = cva("flex h-lh shrink-0 items-center text-sm", {
  variants: {
    variant: {
      default: "",
      success: "[&_svg]:text-text-success",
      danger: "[&_svg]:text-text-danger",
      warning: "[&_svg]:text-text-warning",
      info: "[&_svg]:text-text-info",
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

export const toastIconVariants = (...args: Parameters<typeof toastIconCva>) => cn(toastIconCva(...args))

export const toastTextClassName = "flex min-w-0 flex-1 flex-col gap-xs"

export const toastTitleClassName = "text-sm font-medium text-text-primary"

export const toastDescriptionClassName = "text-sm text-text-secondary"

// A 24px button around the 16px X, with the neutral overlays and a size-target-min hit area, like Label's info button.
// Not transition-colors: it would fade the focus ring in from the text color.
export const toastCloseClassName = [
  "relative inline-flex size-6 shrink-0 items-center justify-center rounded-element text-icon-secondary [&_svg]:size-icon-md [&_svg]:text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
].join(" ")

export const STATUS_ICONS = {
  success: IconCircleCheck,
  danger: IconAlertCircle,
  warning: IconAlertTriangle,
  info: IconInfoCircle,
} as const

export type ToastVariant = NonNullable<VariantProps<typeof toastIconCva>["variant"]>

export const DEFAULT_LABELS: Required<ToasterLabels> = { region: "Notifications", dismiss: "Dismiss" }

export const TOAST_DURATION = 5000

export const SWIPE_THRESHOLD = 50

// How far each toast behind the front one peeks out, and how much smaller it gets, per step back.
const STACK_SCALE_STEP = 0.05

/**
 * Lays out the toasts of a stacked Toaster. Collapsed, they overlap: the newest in front, each older one shrunk to the
 * height of the front one and moved up by the gap, so its top edge shows. Expanded, they sit one above the other with
 * the gap between them. Past maxVisible the oldest are hidden, also from assistive technology and Tab, until a newer
 * one closes. Returns the cleanup.
 */
export function layoutToastStack(list: HTMLOListElement, enabled: boolean, expanded: boolean, maxVisible: number, edge: "top" | "bottom") {
  const items = () => Array.from(list.querySelectorAll<HTMLElement>('[data-slot="toast"]'))
  const reset = (item: HTMLElement) => {
    for (const property of ["translate", "scale", "maxHeight", "overflow", "visibility", "zIndex"] as const) item.style[property] = ""
    delete item.dataset["stackIndex"]
    delete item.dataset["stackY"]
    delete item.dataset["stackHidden"]
    delete item.dataset["stackBehind"]
  }
  const layout = () => {
    const all = items()
    if (!enabled) {
      all.forEach(reset)
      list.style.minHeight = ""
      list.style.removeProperty("--toast-stack-expanded-height")
      return
    }
    // A closing toast keeps its place while it leaves; the rest close up behind it.
    const open = all.filter((item) => item.dataset["state"] !== "closed").reverse()
    // The bridge below a toast would count in its scrollHeight, so it is taken off before measuring.
    for (const item of all) delete item.dataset["stackBehind"]
    const gap = parseFloat(getComputedStyle(list).rowGap) || 0
    const heights = open.map((item) => item.scrollHeight + (item.offsetHeight - item.clientHeight))
    const front = heights[0] ?? 0
    // Older toasts peek out away from the edge: up from the bottom, down from the top.
    const direction = edge === "bottom" ? -1 : 1
    let offset = 0
    open.forEach((item, index) => {
      const hidden = index >= maxVisible
      const y = index === 0 ? 0 : direction * (expanded ? offset : index * gap)
      offset += heights[index] + gap
      item.dataset["stackIndex"] = String(index)
      item.dataset["stackY"] = String(y)
      if (index > 0) item.dataset["stackBehind"] = ""
      if (hidden) item.dataset["stackHidden"] = ""
      else delete item.dataset["stackHidden"]
      // The front toast keeps no inline position, so it rises in like any toast.
      item.style.translate = y === 0 ? "" : `0 ${y}px`
      item.style.scale = expanded || index === 0 ? "" : String(Math.max(0, 1 - index * STACK_SCALE_STEP))
      item.style.maxHeight = expanded || index === 0 ? "" : `${front}px`
      item.style.overflow = expanded || index === 0 ? "" : "hidden"
      item.style.visibility = hidden ? "hidden" : ""
    })
    // The viewport grows over the whole stack, so the pointer can move across the gaps without collapsing it.
    const shown = Math.min(open.length, maxVisible)
    const spread = heights.slice(0, shown).reduce((sum, h) => sum + h, 0) + gap * Math.max(0, shown - 1)
    const height = expanded ? spread : front + gap * Math.max(0, shown - 1)
    const padding = parseFloat(getComputedStyle(list).paddingTop) + parseFloat(getComputedStyle(list).paddingBottom) || 0
    list.style.minHeight = open.length > 1 ? `${height + padding}px` : ""
    // The spread-out height, collapsed or not, so a Toaster laid out in the page (a docs demo) can keep that room and
    // not grow when the stack spreads out.
    if (open.length > 1) list.style.setProperty("--toast-stack-expanded-height", `${spread + padding}px`)
    else list.style.removeProperty("--toast-stack-expanded-height")
  }
  layout()
  const sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => layout())
  const watchSizes = () => {
    sizes?.disconnect()
    for (const item of items()) sizes?.observe(item)
  }
  watchSizes()
  // A toast arrives or leaves, or starts to close.
  const changes = new MutationObserver((mutations) => {
    if (!mutations.some((m) => m.type === "childList" || (m.attributeName === "data-state" && (m.target as HTMLElement).dataset["slot"] === "toast"))) return
    watchSizes()
    layout()
  })
  changes.observe(list, { childList: true, subtree: true, attributes: true })
  return () => {
    changes.disconnect()
    sizes?.disconnect()
    if (!enabled) return
    for (const item of items()) reset(item)
    list.style.minHeight = ""
    list.style.removeProperty("--toast-stack-expanded-height")
  }
}

export type ToasterLabels = {
  /** What screen readers call the toasts: the region, and the word read before each toast. Default "Notifications". */
  region?: string
  /** The name of each toast's close button. Default "Dismiss". */
  dismiss?: string
}
export type ToastOptions = {
  variant?: ToastVariant
  /** What happened, in a few words: Changes saved. */
  title?: Content
  /** One more sentence, when the title is not enough. */
  description?: Content
  /** An `<ng-template>` with one wwToastAction, such as Undo. */
  action?: TemplateRef<unknown>
  /** The close button, named Dismiss. Default true. */
  dismissible?: boolean
  /** How long it stays, in ms. Infinity keeps it until it is closed. */
  duration?: number
  /** The corner or edge it shows in. Defaults to the position of the Toaster. */
  position?: ToastPosition
  /** Reuse an id to replace the toast that has it, such as one Saved toast however often the user saves. */
  id?: string
}
type ToastRecord = Omit<ToastOptions, "id"> & { id: string; key: string; open: boolean }

// The open toasts, and the mounted Toasters in mount order: the first one shows the toast() toasts.
const records = signal<readonly ToastRecord[]>([])
const toasters = signal<readonly Toaster[]>([])
let nextId = 0
let nextKey = 0
// Longer than any exit. A closed record is dropped after it even if no exit animation ran (styles missing).
const FORGET_AFTER = 1000

function closeToasts(keys: string[]) {
  if (!keys.length) return
  records.update((all) => all.map((record) => (keys.includes(record.key) ? { ...record, open: false } : record)))
  for (const key of keys) setTimeout(() => forgetToast(key), FORGET_AFTER)
}
function forgetToast(key: string) {
  if (untracked(records).some((record) => record.key === key)) records.update((all) => all.filter((record) => record.key !== key))
}

/** Shows a toast in the Toaster and returns its id. Call it from an event handler, after the action it reports. */
function showToast({ id = `toast${++nextId}`, ...options }: ToastOptions): string {
  if (typeof window === "undefined") return id
  const key = String(++nextKey)
  records.update((all) => [...all.filter((record) => record.id !== id), { id, key, open: true, ...options }])
  return id
}

export const toast = Object.assign(showToast, {
  /** With an id, that toast closes; without one, every toast does. */
  dismiss: (id?: string) => closeToasts(untracked(records).filter((record) => record.open && (id === undefined || record.id === id)).map((record) => record.key)),
})

/**
 * One toast. Show it with `toast({ title: "Saved" })`, or with state: write `<ww-toast [(open)]="saved" title="Saved" />` in
 * the Toaster. It is polite: a toast never interrupts what a screen reader is reading. Errors that block work belong in
 * the page.
 */
@Component({
  selector: "ww-toast",
  imports: [Icon, NgTemplateOutlet, Rest],
  template: `
    @if (present()) {
      <!-- The toast is focusable so F8 and Tab reach it, and Escape closes it. -->
      <li
        #root
        tabindex="0"
        data-slot="toast"
        style="user-select: none; touch-action: none"
        [attr.data-variant]="variant()"
        [attr.data-state]="open() ? 'open' : 'closed'"
        [attr.data-swipe-direction]="direction()"
        [class]="classes()"
        [wwRest]="rest"
        (keydown)="keydown($event)"
        (pointerdown)="pointerdown($event)"
        (pointermove)="pointermove($event)"
        (pointerup)="pointerup($event)"
        (pointercancel)="pointercancel($event)"
      >
        @if (statusIcon(); as icon) {<span data-slot="toast-icon" aria-hidden="true" [class]="iconClasses()"><svg [wwIcon]="icon" size="16"></svg></span>}
        <div [class]="textClasses">
          @let heading = titleTemplate() ?? title();
          @let more = descriptionTemplate() ?? description();
          <div data-slot="toast-title" [class]="titleClasses">@if (isTemplate(heading)) {<ng-container [ngTemplateOutlet]="heading" />} @else {{{ heading }}}</div>
          @if (more) {<div data-slot="toast-description" [class]="descriptionClasses">@if (isTemplate(more)) {<ng-container [ngTemplateOutlet]="more" />} @else {{{ more }}}</div>}
          <ng-content />
        </div>
        @if (actionTemplate() ?? action(); as action) {<ng-container [ngTemplateOutlet]="action" [ngTemplateOutletInjector]="injector" />}
        @if (dismissible()) {
          <!-- Left out of what screen readers hear when the toast arrives: its name is a word, not news. -->
          <button type="button" data-slot="toast-close" data-toast-announce-exclude="" [class]="closeClasses" (click)="close()">
            <svg [wwIcon]="IconX" size="16" aria-hidden="true"></svg>
            <span class="sr-only">{{ dismissWord() }}</span>
          </button>
        }
      </li>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Toast extends Part {
  /** Without [(open)] the toast stays open until it closes itself. */
  readonly open = model(true)
  readonly variant = input<ToastVariant>("default")
  /** What happened, in a few words: Changes saved. */
  readonly title = input<Content>()
  /** One more sentence, when the title is not enough. */
  readonly description = input<Content>()
  /** An `<ng-template>` with one wwToastAction, such as Undo. */
  readonly action = input<TemplateRef<unknown>>()
  /** The close button, named Dismiss. */
  readonly dismissible = input(true, { transform: (value: unknown) => value === undefined || booleanAttribute(value) })
  /** How long it stays, in ms. Defaults to 5000, from the Toaster. Infinity keeps it until it is closed. */
  readonly duration = input<number | undefined, unknown>(undefined, { transform: (value) => (value === undefined ? undefined : numberAttribute(value)) })
  /** The toast has left, after its exit animation. */
  readonly exit = output<void>()
  /** The title. An `<ng-template #title>` takes richer content. */
  readonly titleTemplate = contentChild("title", { read: TemplateRef, descendants: false })
  /** One more sentence, when the title is not enough. */
  readonly descriptionTemplate = contentChild("description", { read: TemplateRef, descendants: false })
  /** One wwToastAction, such as Undo. */
  readonly actionTemplate = contentChild("action", { read: TemplateRef, descendants: false })

  private readonly toaster = inject(Toaster, { optional: true })
  private readonly ownGroup = inject(ToasterGroup, { optional: true })
  private readonly group = computed(() => this.ownGroup ?? this.toaster?.main())
  private readonly root = viewChild<ElementRef<HTMLElement>>("root")
  private readonly document = inject(DOCUMENT)
  protected readonly present = usePresence(this.open, () => this.root()?.nativeElement)
  private readonly position = computed(() => this.ownGroup?.position() ?? this.toaster?.position() ?? "bottom-right")
  protected readonly direction = computed(() => SWIPE_DIRECTIONS[this.position()])
  protected readonly dismissWord = computed(() => this.toaster?.words().dismiss ?? DEFAULT_LABELS.dismiss)
  protected readonly statusIcon = computed(() => {
    const variant = this.variant()
    return variant === "default" ? undefined : STATUS_ICONS[variant]
  })
  protected readonly classes = computed(() => cn(toastBaseClassName, toastMotionClassNames[this.position()], this.class()))
  protected readonly iconClasses = computed(() => toastIconVariants({ variant: this.variant() }))
  protected readonly textClasses = toastTextClassName
  protected readonly titleClasses = toastTitleClassName
  protected readonly descriptionClasses = toastDescriptionClassName
  protected readonly closeClasses = toastCloseClassName
  protected readonly isTemplate = isTemplate
  protected readonly IconX = IconX
  /** An action passed to toast() is made outside this toast, so it is handed the toast it closes. */
  protected readonly injector = Injector.create({ providers: [{ provide: Toast, useValue: this }], parent: inject(Injector) })

  constructor() {
    super()
    // Read-only for an agent: the feedback a person reads after an action. Its action Button is listed on its own.
    const slotText = (name: string) => (this.root()?.nativeElement.querySelector(`[data-slot="${name}"]`)?.textContent ?? "").replace(/\s+/g, " ").trim()
    useAgentControl(() => ({
      kind: "toast",
      name: () => slotText("toast-title"),
      element: () => (this.open() ? (this.root()?.nativeElement ?? null) : null),
      state: () => {
        const text = slotText("toast-description")
        return { variant: this.variant(), title: slotText("toast-title"), ...(text ? { description: text } : {}) }
      },
      actions: {},
    }))
    this.startTimer()
    this.startAnnouncing()
    let was = untracked(this.present)
    effect(() => {
      const now = this.present()
      if (was && !now) untracked(() => this.exit.emit())
      was = now
    })
  }

  close() {
    const { activeElement } = this.document
    // Focus would be lost with the toast: it goes to the list of toasts instead.
    if (this.root()?.nativeElement.contains(activeElement)) this.group()?.focus()
    this.open.set(false)
  }

  /** The time it stays: it waits while the pointer is over the toasts or focus is in them, then runs on. */
  private startTimer() {
    let remaining = 0
    let of: number | undefined
    afterRenderEffect((onCleanup) => {
      if (!this.open()) {
        of = undefined
        return
      }
      const duration = this.duration() ?? TOAST_DURATION
      if (of !== duration) [of, remaining] = [duration, duration]
      if (!Number.isFinite(duration) || this.group()?.paused()) return
      const startedAt = Date.now()
      const timer = setTimeout(() => this.close(), Math.max(0, remaining))
      onCleanup(() => {
        clearTimeout(timer)
        remaining -= Date.now() - startedAt
      })
    })
  }

  /**
   * What screen readers hear when it arrives: the region's name and the toast's text, an action by its altText. Read from
   * a live region at the end of the page for a second, then removed.
   */
  private startAnnouncing() {
    let status: HTMLElement | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    const { document } = this
    const announce = () => {
      const element = this.root()?.nativeElement
      if (!element || !status) return
      const parts: string[] = []
      const walk = (node: Node) => {
        if (node instanceof HTMLElement) {
          const { toastAnnounceAlt, toastAnnounceExclude } = node.dataset as Record<"toastAnnounceAlt" | "toastAnnounceExclude", string | undefined>
          if (toastAnnounceAlt !== undefined) return void parts.push(toastAnnounceAlt)
          if (toastAnnounceExclude !== undefined || node.getAttribute("aria-hidden") === "true") return
          node.childNodes.forEach(walk)
          // The spaces between tags in the markup are not part of the toast's text.
        } else if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) parts.push(node.textContent)
      }
      walk(element)
      const { region } = this.toaster?.words() ?? { region: "" }
      status.textContent = `${region} ${parts.join("")}`.trim()
      clearTimeout(timer)
      timer = setTimeout(() => status && (status.textContent = ""), 1000)
    }
    afterRenderEffect(() => {
      if (!this.open()) return
      if (!status) {
        status = document.createElement("span")
        status.setAttribute("role", "status")
        status.setAttribute("aria-live", "polite")
        status.className = "sr-only"
        document.body.append(status)
      }
      // A live region is only read when it changes after it was put on the page.
      requestAnimationFrame(announce)
    })
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(timer)
      status?.remove()
    })
  }

  protected keydown(event: KeyboardEvent) {
    if (event.key !== "Escape") return
    event.preventDefault()
    this.close()
  }

  // Swipe to dismiss, along the edge it hangs on. The toast follows the finger and closes past the threshold; let go
  // early, it springs back. In a stack it keeps its place in the stack while it moves.
  private swipe: { x: number; y: number; moved: number; moving: boolean } | null = null

  protected pointerdown(event: PointerEvent) {
    if (event.button === 0) this.swipe = { x: event.clientX, y: event.clientY, moved: 0, moving: false }
  }
  protected pointermove(event: PointerEvent) {
    const element = this.root()?.nativeElement
    const { swipe } = this
    if (!swipe || !element) return
    const direction = this.direction()
    const horizontal = direction === "left" || direction === "right"
    const [x, y] = [event.clientX - swipe.x, event.clientY - swipe.y]
    const along = (direction === "left" || direction === "up" ? Math.min : Math.max)(0, horizontal ? x : y)
    const buffer = event.pointerType === "touch" ? 10 : 2
    if (swipe.moving || Math.abs(along) > buffer) {
      if (!swipe.moving) this.capture(element, event.pointerId, true)
      swipe.moving = true
      swipe.moved = Math.abs(along)
      const stackY = Number(element.dataset["stackY"] ?? 0)
      element.dataset["swipe"] = "move"
      element.style.translate = horizontal ? `${along}px ${stackY}px` : `0 ${stackY + along}px`
    } else if (Math.abs(horizontal ? y : x) > buffer) this.swipe = null
  }
  protected pointercancel(event: PointerEvent) {
    const element = this.endSwipe(event)
    if (element) this.springBack(element)
  }
  protected pointerup(event: PointerEvent) {
    const moved = this.swipe?.moved ?? 0
    const element = this.endSwipe(event)
    if (!element) return
    if (moved >= SWIPE_THRESHOLD) {
      element.dataset["swipe"] = "end"
      this.close()
    } else this.springBack(element)
    // The click that follows the swipe does not press a button inside.
    const suppress = (click: MouseEvent) => {
      click.preventDefault()
      click.stopPropagation()
    }
    element.addEventListener("click", suppress, { capture: true, once: true })
    setTimeout(() => element.removeEventListener("click", suppress, { capture: true }))
  }
  /** The toast, when a swipe was under way. */
  private endSwipe(event: PointerEvent) {
    const element = this.root()?.nativeElement
    const { swipe } = this
    this.swipe = null
    if (!element || !swipe?.moving) return undefined
    this.capture(element, event.pointerId, false)
    return element
  }
  private springBack(element: HTMLElement) {
    element.dataset["swipe"] = "cancel"
    const y = element.dataset["stackY"]
    element.style.translate = y ? `0 ${y}px` : ""
  }
  private capture(element: HTMLElement, pointerId: number, on: boolean) {
    try {
      if (on) element.setPointerCapture?.(pointerId)
      else element.releasePointerCapture?.(pointerId)
    } catch {
      // A pointer that is already gone cannot be captured.
    }
  }
}

/**
 * On a Button, which it draws small and secondary: `<button wwButton wwToastAction altText="Undo from History">Undo</button>`.
 * The toast closes when it is pressed, unless your (click) calls preventDefault().
 */
@Directive({
  selector: "button[wwToastAction]",
  providers: [{ provide: BUTTON_GROUP, useValue: { variant: () => "secondary", size: () => "sm" } }],
  host: { "data-toast-announce-exclude": "", "[attr.data-toast-announce-alt]": "altText()" },
})
export class ToastAction {
  /** How to do the same without the toast, for screen readers: "Undo from the History panel". */
  readonly altText = input.required<string>()

  constructor() {
    const toast = inject(Toast, { optional: true })
    useSlot("toast-action")
    listenAfterApp("click", () => toast?.close())
  }
}

/** The toasts of one position: its own list and stack, since a list sits in one place on the screen. */
@Component({
  selector: "ww-toaster-group",
  imports: [NgTemplateOutlet, Rest, Toast],
  template: `
    <div role="region" tabindex="-1" [attr.aria-label]="regionLabel()">
      <ol
        #viewport
        tabindex="-1"
        data-slot="toast-viewport"
        [attr.data-position]="position()"
        [attr.data-stack]="toaster.stack() || null"
        [attr.data-expanded]="expanded() || null"
        [class]="classes()"
        [wwRest]="toaster.attributes"
        (pointerenter)="hovered.set(true)"
        (pointerleave)="hovered.set(false)"
        (keydown)="keyboard.set(true)"
        (focusin)="focusin($event)"
        (focusout)="focusout($event)"
      >
        @for (record of records(); track record.key) {
          <ww-toast
            [variant]="record.variant ?? 'default'"
            [title]="record.title"
            [description]="record.description"
            [action]="record.action"
            [dismissible]="record.dismissible"
            [duration]="record.duration"
            [open]="record.open"
            (openChange)="$event || closeToast(record.key)"
            (exit)="forget(record.key)"
          />
        }
        <ng-container [ngTemplateOutlet]="content()" />
      </ol>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class ToasterGroup {
  readonly position = input.required<ToastPosition>()
  /** What the app put inside the Toaster. */
  readonly content = input.required<TemplateRef<unknown> | null>()

  protected readonly toaster = inject(Toaster)
  private readonly viewport = viewChild.required<ElementRef<HTMLOListElement>>("viewport")
  protected readonly records = computed(() => this.toaster.shown().filter((record) => (record.position ?? this.toaster.position()) === this.position()))
  protected readonly hovered = signal(false)
  protected readonly focused = signal(false)
  protected readonly keyboard = signal(false)
  private readonly background = signal(false)
  protected readonly expanded = computed(() => this.toaster.stack() && (this.hovered() || this.focused()))
  /**
   * Every timer waits while the pointer is over the toasts, keyboard focus is in them or the page is in the background.
   * The focus a press leaves behind only spreads the stack.
   */
  readonly paused = computed(() => this.hovered() || this.keyboard() || this.background())
  private readonly edge = computed(() => (this.position().startsWith("top") ? "top" : "bottom"))
  protected readonly regionLabel = computed(() => (this.toaster.label() ?? `${this.toaster.words().region} ({hotkey})`).replace("{hotkey}", "F8"))
  protected readonly classes = computed(() => {
    const top = this.edge() === "top"
    const layout = this.toaster.stack() ? (top ? toastStackTopClassName : toastStackClassName) : top && "flex-col-reverse"
    return cn(toastViewportBaseClassName, toastViewportPositionClassNames[this.position()], layout, this.toaster.class())
  })

  constructor() {
    const page = inject(DOCUMENT)
    const destroyRef = inject(DestroyRef)
    // A press on a toast does not count as outside an open dialog.
    useBranch(() => this.viewport().nativeElement)
    afterRenderEffect((onCleanup) => {
      onCleanup(layoutToastStack(this.viewport().nativeElement, this.toaster.stack(), this.expanded(), Math.max(1, this.toaster.maxVisible()), this.edge()))
    })
    afterNextRender(() => {
      const view = page.defaultView!
      const hotkey = (event: KeyboardEvent) => {
        if (event.key === "F8" && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) this.focus()
      }
      let blurred = false
      const check = () => this.background.set(page.hidden || blurred)
      // A frame that loses focus to the page around it is still in sight, so only a top page counts a lost focus.
      const blur = () => {
        blurred = view.parent === view
        check()
      }
      const focus = () => {
        blurred = false
        check()
      }
      page.addEventListener("keydown", hotkey)
      view.addEventListener("blur", blur)
      view.addEventListener("focus", focus)
      page.addEventListener("visibilitychange", check)
      check()
      destroyRef.onDestroy(() => {
        page.removeEventListener("keydown", hotkey)
        view.removeEventListener("blur", blur)
        view.removeEventListener("focus", focus)
        page.removeEventListener("visibilitychange", check)
      })
    })
  }

  focus() {
    this.viewport().nativeElement.focus()
  }
  protected focusin(event: FocusEvent) {
    this.focused.set(true)
    this.keyboard.set((event.target as Element).matches(":focus-visible"))
  }
  protected focusout(event: FocusEvent) {
    if (this.viewport().nativeElement.contains(event.relatedTarget as Node | null)) return
    this.focused.set(false)
    this.keyboard.set(false)
  }
  protected closeToast(key: string) {
    closeToasts([key])
  }
  protected forget(key: string) {
    forgetToast(key)
  }
}

/**
 * Where toasts show. Put one `<ww-toaster />` at the root of the app. F8 moves focus to the toasts. A `<ww-toast>` you show
 * with state goes inside it.
 */
@Component({
  selector: "ww-toaster",
  imports: [ToasterGroup],
  template: `
    <ng-template #content><ng-content /></ng-template>
    @for (at of positions(); track at) {
      <ww-toaster-group [position]="at" [content]="at === position() ? content : null" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class Toaster extends Part {
  /** Where the toasts show: a corner, or the center of the top or bottom edge. A toast() call can pick its own. Default "bottom-right". */
  readonly position = input<ToastPosition>("bottom-right")
  /** Overlap the toasts, newest in front, and spread them out on hover or focus. Off, they sit in a column. */
  readonly stack = input(true, { transform: booleanAttribute })
  /** How many toasts show at once. Older ones wait, hidden, until a newer one closes. */
  readonly maxVisible = input(3, { transform: numberAttribute })
  /** The words screen readers hear, in the page's language. label, when set, still names the region. */
  readonly labels = input<ToasterLabels>()
  /** The name of the region. {hotkey} stands for F8. */
  readonly label = input<string>()

  /** The other attributes of the tag, which every list takes. */
  get attributes() {
    return this.rest
  }
  private readonly groups = viewChildren(ToasterGroup)
  /** The list of the Toaster's own position, for its children and the F8 hotkey. */
  readonly main = computed(() => this.groups().find((group) => group.position() === this.position()))
  readonly words = computed(() => ({ region: this.labels()?.region ?? DEFAULT_LABELS.region, dismiss: this.labels()?.dismiss ?? DEFAULT_LABELS.dismiss }))
  // Only the first mounted Toaster shows the toast() toasts.
  readonly shown = computed(() => (toasters()[0] === this ? records() : []))
  // A toast() call that picks another position adds a list there for as long as it has toasts.
  protected readonly positions = computed(() => {
    const used = new Set(this.shown().map((record) => record.position ?? this.position()))
    return TOAST_POSITIONS.filter((position) => position === this.position() || used.has(position))
  })

  constructor() {
    super()
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      toasters.update((all) => [...all, this])
      destroyRef.onDestroy(() => toasters.update((all) => all.filter((other) => other !== this)))
    })
  }
}
