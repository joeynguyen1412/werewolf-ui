import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, Directive, ElementRef, TemplateRef, afterNextRender, afterRenderEffect, booleanAttribute, computed, contentChild, effect, inject, input, model, numberAttribute, signal, untracked, viewChild } from "@angular/core"
import IconCheck from "@tabler/icons-angular/icons/IconCheck"
import IconChevronDown from "@tabler/icons-angular/icons/IconChevronDown"
import IconChevronUp from "@tabler/icons-angular/icons/IconChevronUp"
import IconSelector from "@tabler/icons-angular/icons/IconSelector"
import { cva } from "class-variance-authority"

import { selectControl, selectParts, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { Collection } from "@/registry/werewolf/angular/lib/collection"
import { FormPart, useAnnounce, useFieldControl, useFormReset } from "@/registry/werewolf/angular/lib/form"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Layer, OFF_PAGE, OVERLAY_ROOT, Portal, useFloating, useFocusScope, useModalPage, type Align, type Side } from "@/registry/werewolf/angular/lib/overlay"
import { Part, Rest, StyledPart, listenAfterApp, useSlot, type ClassValue } from "@/registry/werewolf/angular/lib/part"
import { isLetter, useTypeahead } from "@/registry/werewolf/angular/lib/typeahead"
import {
  fieldDisabledClassName,
  fieldFocusClassName,
  fieldHoverClassName,
  fieldSurfaceClassName,
} from "@/registry/werewolf/lib/field-surface"
import { cn } from "@/registry/werewolf/lib/utils"

export { Portal }

export const selectTriggerVariants = cva(
  [
    "relative flex w-full min-w-0 items-center justify-between gap-sm",
    "rounded-element",
    fieldSurfaceClassName,
    "font-sans text-input text-text-primary",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    "outline-hidden",
    fieldHoverClassName,
    fieldFocusClassName,
    "data-placeholder:text-text-secondary",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
    // sm is 28px; the hit area keeps it a 44px target on touch without changing its look.
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    fieldDisabledClassName,
    "disabled:[&_svg]:text-icon-disabled",
    "aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "h-element-sm px-md",
        md: "h-element-md px-md",
        lg: "h-element-lg px-md",
        xl: "h-element-xl px-lg",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

export const selectContentClassName = [
  "relative z-popover overflow-hidden",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xs font-sans text-text-primary shadow-med",
  // Fades and scales in on open, only when the user allows motion; otherwise it fades in. The Select list closes at
  // once: its primitive removes it without waiting for an animation. Combobox reuses these classes in a popover,
  // which does wait, so there it leaves the same way it came, faster, and grows from the edge facing the field.
  "transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale",
  "data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left",
].join(" ")

export const selectItemClassName = [
  "flex h-element-md w-full cursor-default items-center justify-between gap-sm select-none",
  "rounded-item px-sm text-sm text-text-primary",
  "outline-hidden data-highlighted:overlay-hover",
].join(" ")

export const selectIndicatorClassName = "flex items-center text-icon-primary"

// The heading of a group of options: one step smaller than an option, secondary text, the same inline padding so the
// two line up. Not focusable; the group is labelled by it.
export const selectLabelClassName = "flex h-element-sm items-center px-sm text-xs font-medium text-text-secondary"

// A line between groups, across the full list: -mx-xs cancels the list padding.
export const selectSeparatorClassName = "-mx-xs my-xs border-t border-border"

// Only rendered while options are out of view above or below.
export const selectScrollButtonClassName = "flex cursor-default items-center justify-center py-xs text-icon-secondary"

// The leading icon sits with the value on the start side: 16px in sm, md and lg, 20px in xl, like Input.
// gap-xs between icon and value in sm, gap-sm from md up (DESIGN.md icon gaps).
export const selectLeadingClassName = "flex min-w-0 flex-1 items-center"

export const selectLeadingGaps = { sm: "gap-xs", md: "gap-sm", lg: "gap-sm", xl: "gap-sm" } as const

export const selectLeadingIconSizes = {
  sm: "[&_svg:not([class*='size-'])]:size-icon-md",
  md: "[&_svg:not([class*='size-'])]:size-icon-md",
  lg: "[&_svg:not([class*='size-'])]:size-icon-md",
  xl: "[&_svg:not([class*='size-'])]:size-icon-lg",
} as const

export type SelectSize = "sm" | "md" | "lg" | "xl"

/** Room kept between the list and the edges of the window, in px. */
const MARGIN = 10

/**
 * Holds the trigger and the list, and the value they share:
 * `<ww-select [(value)]="role"><button wwSelectTrigger id="role"><span wwSelectValue placeholder="Choose a role"></span></button><ww-select-content *wwPortal><div wwSelectItem value="viewer">Viewer</div></ww-select-content></ww-select>`.
 */
@Component({
  selector: "ww-select",
  template: `
    <ng-content />
    @if (name() || required()) {
      <!-- Takes part in a form like a native select: the trigger is what people press. -->
      <select
        #native
        aria-hidden="true"
        tabindex="-1"
        style="position: absolute; border: 0; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; overflow-wrap: normal"
        [attr.name]="name()"
        [attr.autocomplete]="autocomplete()"
        [required]="required()"
        [disabled]="disabled()"
        (change)="fill($event)"
        (focus)="focus()"
      >
        @if (!value()) {<option value="" selected></option>}
        @for (option of options(); track option.value) {<option [value]="option.value" [selected]="option.value === value()">{{ option.label }}</option>}
      </select>
    }
  `,
  providers: [{ provide: OVERLAY_ROOT, useExisting: Select }],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Select extends FormPart {
  /** The chosen option: bind it with [(value)]. */
  readonly value = model<string | undefined>()
  /** [(open)] opens and closes it from the app. Its trigger and Escape write back to it. */
  readonly open = model(false)
  readonly dir = input<"ltr" | "rtl">()
  readonly autocomplete = input<string>()

  readonly readsClosed = true
  readonly trigger = signal<HTMLButtonElement | null>(null)
  readonly contentId = useId("select")
  readonly collection = new Collection<SelectItem>()
  readonly agent = selectParts()
  /** The words of each option, kept while its list is made again. */
  readonly labels = signal<ReadonlyMap<string, string>>(new Map())
  protected readonly options = computed(() => {
    const labels = new Map(this.labels())
    const value = this.value()
    if (value && !labels.has(value)) labels.set(value, value)
    return Array.from(labels, ([value, label]) => ({ value, label }))
  })
  private readonly native = viewChild<ElementRef<HTMLSelectElement>>("native")
  private readonly announce = useAnnounce(() => this.native()?.nativeElement)
  /** Where the press that opened the list landed, until it is let go. */
  pressedAt: { x: number; y: number } | null = null

  constructor() {
    super()
    useFormReset(
      () => this.trigger() ?? undefined,
      this.value,
      (initial) => this.value.set(initial),
      (initial) => {
        for (const option of Array.from(this.native()?.nativeElement.options ?? [])) option.defaultSelected = option.value === (initial ?? "")
      },
    )
    useAgentControl(() =>
      selectControl({
        trigger: this.trigger,
        parts: this.agent,
        value: this.value(),
        required: this.required(),
        onSelect: (value) => this.pick(value),
      }),
    )
  }

  /** Moves focus to the trigger. */
  focus(options?: FocusOptions) {
    this.trigger()?.focus(options)
  }

  pick(value: string) {
    this.open.set(false)
    if (value === this.value()) return
    this.value.set(value)
    this.announce()
  }

  /** The browser filled the field in, as it does with a saved address. */
  protected fill(event: Event) {
    const { value } = event.target as HTMLSelectElement
    if (value !== (this.value() ?? "")) this.value.set(value)
  }

  isInvalid() {
    return this.showInvalid()
  }
  left() {
    if (!this.open()) this.leave()
  }
}

/** The button that shows the value and opens the list. An `<ng-template #leadingIcon>` holds an icon before the value. */
@Component({
  selector: "button[wwSelectTrigger]",
  imports: [Icon, NgTemplateOutlet],
  template: `
    <ng-template #content><ng-content /></ng-template>
    @if (leadingIcon(); as icon) {
      <span [class]="leadingClasses()"><span data-slot="select-leading-icon" aria-hidden="true" [class]="iconClasses()"><ng-container [ngTemplateOutlet]="icon" /></span><ng-container [ngTemplateOutlet]="content" /></span>
    } @else {
      <ng-container [ngTemplateOutlet]="content" />
    }
    <!-- 16px in sm, md and lg controls, 20px in xl. -->
    <svg [wwIcon]="IconSelector" [size]="size() === 'xl' ? 20 : 16" aria-hidden="true"></svg>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: "button",
    role: "combobox",
    "aria-autocomplete": "none",
    "[attr.id]": "id() ?? field?.id() ?? select.id()",
    "[attr.aria-expanded]": "select.open()",
    "[attr.aria-controls]": "select.open() ? select.contentId : null",
    "[attr.aria-required]": "select.required() || field?.required() || null",
    "[attr.aria-invalid]": "invalid() || field?.invalid() ? 'true' : (select.isInvalid() ?? ariaInvalid())",
    "[attr.aria-label]": "ariaLabel() ?? select.ariaLabel()",
    "[attr.aria-labelledby]": "ariaLabelledby() ?? select.ariaLabelledby()",
    "[attr.aria-describedby]": "ariaDescribedby() ?? field?.describedBy() ?? select.ariaDescribedby()",
    "[attr.dir]": "select.dir()",
    "[attr.data-size]": "size()",
    "[attr.data-state]": "select.open() ? 'open' : 'closed'",
    "[attr.data-placeholder]": "select.value() ? null : ''",
    "[attr.data-disabled]": "off() ? '' : null",
    "[disabled]": "off()",
    "(blur)": "select.left()",
  },
})
export class SelectTrigger extends StyledPart {
  readonly id = input<string>()
  readonly size = input<SelectSize>("md")
  /** Marks the value as wrong: sets aria-invalid, which draws the danger border. Pair it with an error message. */
  readonly invalid = input(false, { transform: booleanAttribute })
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly ariaLabel = input<string | null>(null, { alias: "aria-label" })
  readonly ariaLabelledby = input<string | null>(null, { alias: "aria-labelledby" })
  readonly ariaDescribedby = input<string | null>(null, { alias: "aria-describedby" })
  readonly ariaInvalid = input<boolean | "true" | "false" | null>(null, { alias: "aria-invalid" })
  /** A decorative icon before the value (a globe for language). Hidden from screen readers. */
  readonly leadingIcon = contentChild("leadingIcon", { read: TemplateRef, descendants: false })

  protected readonly select = inject(Select)
  protected readonly field = useFieldControl()
  protected readonly off = computed(() => this.disabled() || this.select.disabled() || Boolean(this.field?.disabled()))
  protected readonly base = () => selectTriggerVariants({ size: this.size() })
  protected readonly leadingClasses = computed(() => cn(selectLeadingClassName, selectLeadingGaps[this.size()]))
  protected readonly iconClasses = computed(() => cn("flex shrink-0", selectLeadingIconSizes[this.size()]))
  protected readonly IconSelector = IconSelector

  constructor() {
    super()
    const { select } = this
    useSlot("select-trigger")
    select.trigger.set(inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement)
    const typeahead = useTypeahead()
    let mouse = false

    listenAfterApp("pointerdown", (event) => {
      mouse = event.pointerType === "mouse"
      if (!mouse || event.button !== 0 || event.ctrlKey || this.off()) return
      // Without this the press would move focus to the button once the list has it.
      event.preventDefault()
      select.pressedAt = { x: event.pageX, y: event.pageY }
      select.open.set(true)
    })
    // A finger opens it when it lets go, so a scroll that starts on the trigger does not. Assistive tools send only a
    // click, which has no detail.
    listenAfterApp("click", (event) => {
      select.focus()
      if (!mouse || !event.detail) select.open.set(true)
      mouse = false
    })
    listenAfterApp("keydown", (event) => {
      if (select.open()) return
      if (event.key === " " && typeahead.typing()) event.preventDefault()
      else if ([" ", "Enter", "ArrowUp", "ArrowDown"].includes(event.key)) {
        event.preventDefault()
        select.open.set(true)
        return
      }
      if (!isLetter(event)) return
      // Typing on the closed Select picks an option by its first letters, as on a native one.
      const options = select.collection.items().filter((item) => !item.disabled())
      const found = typeahead.find(event.key, options, options.find((item) => item.value() === select.value()), (item) => item.label())
      if (found) select.pick(found.value())
    })
  }
}

/** Shows the words of the chosen option, or the placeholder. A long one ends in an ellipsis on one line. */
@Component({
  selector: "span[wwSelectValue]",
  template: `<span style="pointer-events: none">{{ shown() }}</span>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-slot": "select-value" },
})
export class SelectValue extends StyledPart {
  readonly placeholder = input("")

  protected readonly base = "min-w-0 truncate"
  private readonly select = inject(Select)
  // An option's words show once the browser has drawn it; until then the value does, so name the values as they read.
  protected readonly shown = computed(() => {
    const value = this.select.value()
    return value ? (this.select.labels().get(value) ?? value) : this.placeholder()
  })

  constructor() {
    super()
    effect((onCleanup) => {
      const text = this.placeholder().replace(/\s+/g, " ").trim()
      if (text) onCleanup(this.select.agent.bridge.registerPlaceholder(text))
    })
  }
}

/** The list of options, drawn at the end of the page while it is open. Write it with `*wwPortal`. */
@Component({
  selector: "ww-select-content",
  imports: [Icon, NgTemplateOutlet, Rest],
  template: `
    <ng-template #options><ng-content /></ng-template>
    @if (offPage) {
      <ng-container [ngTemplateOutlet]="options" />
    } @else {
      <div
        #panel
        role="listbox"
        tabindex="-1"
        data-slot="select-content"
        style="display: flex; flex-direction: column; box-sizing: border-box; outline: none"
        [style.max-height]="position() === 'popper' ? null : '100%'"
        [id]="select.contentId"
        [attr.dir]="select.dir()"
        [attr.data-state]="select.open() ? 'open' : 'closed'"
        [class]="classes()"
        [wwRest]="rest"
        (keydown)="keydown($event)"
        (contextmenu)="$event.preventDefault()"
      >
        @if (above()) {
          <div #up aria-hidden="true" data-slot="select-scroll-up" style="flex-shrink: 0" [class]="scrollClasses" (pointerdown)="scroll(-1)" (pointermove)="scroll(-1)" (pointerleave)="stopScroll()"><svg [wwIcon]="IconChevronUp" size="16"></svg></div>
        }
        <div #viewport role="presentation" style="position: relative; flex: 1 1 auto; min-height: 0; overflow: hidden auto; scrollbar-width: none" (scroll)="measure()"><ng-container [ngTemplateOutlet]="options" /></div>
        @if (below()) {
          <div aria-hidden="true" data-slot="select-scroll-down" style="flex-shrink: 0" [class]="scrollClasses" (pointerdown)="scroll(1)" (pointermove)="scroll(1)" (pointerleave)="stopScroll()"><svg [wwIcon]="IconChevronDown" size="16"></svg></div>
        }
      </div>
    }
  `,
  providers: [Layer],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectContent extends Part {
  /**
   * item-aligned opens the list over the trigger with the current option on it. popper opens it below or above the
   * trigger like a menu; then side, align and sideOffset apply.
   */
  readonly position = input<"item-aligned" | "popper">("item-aligned")
  /** The preferred side, with position="popper". The list flips when there is no room. */
  readonly side = input<Side>("bottom")
  /** How the list lines up with the trigger along that side, with position="popper". */
  readonly align = input<Align>("start")
  readonly sideOffset = input(0, { transform: numberAttribute })

  protected readonly select = inject(Select)
  protected readonly offPage = inject(OFF_PAGE, { optional: true }) ?? false
  private readonly panel = viewChild<ElementRef<HTMLElement>>("panel")
  private readonly viewport = viewChild<ElementRef<HTMLElement>>("viewport")
  private readonly up = viewChild<ElementRef<HTMLElement>>("up")
  protected readonly above = signal(false)
  protected readonly below = signal(false)
  // Beside the trigger the list keeps to the room there is and scrolls. Over it, placeOver sets the height of its box.
  protected readonly classes = computed(() => cn(selectContentClassName, this.position() === "popper" && "max-h-(--ww-available-height)", this.class()))
  protected readonly scrollClasses = selectScrollButtonClassName
  readonly typeahead = useTypeahead()
  protected readonly IconChevronUp = IconChevronUp
  protected readonly IconChevronDown = IconChevronDown
  private scrolling: ReturnType<typeof setInterval> | undefined

  constructor() {
    super()
    if (this.offPage) return
    const { select } = this
    const page = inject(DOCUMENT)
    const layer = inject(Layer)
    const element = () => this.panel()!.nativeElement
    const popper = () => this.position() === "popper"
    layer.listen({
      element,
      modal: () => true,
      escape: (event) => {
        event.preventDefault()
        select.open.set(false)
      },
      outside: (event) => {
        if (event.type !== "focusin") select.open.set(false)
      },
    })
    useModalPage(element, () => true)
    useFloating({ anchor: () => (popper() ? select.trigger() : null), content: element, side: this.side, align: this.align, sideOffset: this.sideOffset, collisionPadding: () => MARGIN, placed: () => this.measure() })
    afterNextRender(() => {
      if (!untracked(popper)) this.placeOver()
      this.measure()
    })
    useFocusScope(layer, element, {
      trapped: () => select.open(),
      onOpen: (event) => {
        event.preventDefault()
        this.focus(this.current())
      },
      returnTo: () => select.trigger(),
    })
    // The button that scrolls up takes the top line of the list, so what was there moves down with it.
    let shown = false
    afterRenderEffect(() => {
      const up = this.up()?.nativeElement
      const { scrollTop } = this.viewport()!.nativeElement
      if (up && !shown && scrollTop > 0) this.viewport()!.nativeElement.scrollTop = scrollTop + up.offsetHeight
      shown = Boolean(up)
    })

    // A press that opened the list and is let go in place leaves it open; dragged to an option, it picks that one.
    const pressed = select.pressedAt
    select.pressedAt = null
    const letGo = (event: PointerEvent) => {
      if (!pressed) return
      if (Math.max(Math.abs(event.pageX - pressed.x), Math.abs(event.pageY - pressed.y)) <= MARGIN) event.preventDefault()
      else if (!element().contains(event.target as Node)) select.open.set(false)
    }
    const close = () => select.open.set(false)
    const { defaultView } = page
    page.addEventListener("pointerup", letGo, { capture: true, once: true })
    defaultView?.addEventListener("blur", close)
    defaultView?.addEventListener("resize", close)
    inject(DestroyRef).onDestroy(() => {
      this.stopScroll()
      page.removeEventListener("pointerup", letGo, { capture: true })
      defaultView?.removeEventListener("blur", close)
      defaultView?.removeEventListener("resize", close)
    })
  }

  private enabled() {
    return this.select.collection.items().filter((item) => !item.disabled())
  }
  /** The chosen option, or the first one that can be. */
  private current() {
    const items = this.enabled()
    return this.select.collection.items().find((item) => item.value() === this.select.value()) ?? items[0]
  }

  focusPanel() {
    this.panel()?.nativeElement.focus({ preventScroll: true })
  }
  private focus(item: SelectItem | undefined) {
    if (!item) return this.focusPanel()
    const viewport = this.viewport()!.nativeElement
    const items = this.enabled()
    item.element.focus({ preventScroll: true })
    item.element.scrollIntoView({ block: "nearest" })
    // What stands before the first option and after the last one (a label) comes into view with it.
    if (item === items[0]) viewport.scrollTop = 0
    else if (item === items.at(-1)) viewport.scrollTop = viewport.scrollHeight
  }

  /** Puts the list over the trigger with the current option on it, and keeps it in the window. */
  private placeOver() {
    const trigger = this.select.trigger()
    const panel = this.panel()!.nativeElement
    const box = panel.parentElement!
    const item = this.current()?.element
    const view = panel.ownerDocument.defaultView!
    Object.assign(box.style, { display: "flex", flexDirection: "column", position: "fixed", zIndex: getComputedStyle(panel).zIndex })
    if (!trigger) return

    const anchor = trigger.getBoundingClientRect()
    const full = panel.offsetHeight
    // Not getBoundingClientRect: the list is still growing to its full size.
    const within = (element: HTMLElement) => {
      let [left, top] = [0, 0]
      for (let node: HTMLElement | null = element; node && node !== panel; node = node.offsetParent as HTMLElement | null) {
        left += node.offsetLeft
        top += node.offsetTop
        if (node !== element) {
          left += node.clientLeft
          top += node.clientTop
        }
      }
      return { left: left + panel.clientLeft, middle: top + panel.clientTop + element.offsetHeight / 2 }
    }
    const option = item ? within(item).middle : full / 2
    const lowest = view.innerHeight - MARGIN
    const least = Math.min((item?.offsetHeight ?? 0) * 5, full)
    let top = anchor.top + anchor.height / 2 - option
    const hidden = Math.max(MARGIN - top, 0)
    top += hidden
    const height = Math.min(Math.max(Math.min(full - hidden, lowest - top), least), lowest - MARGIN)
    top = Math.min(top, lowest - height)

    // The words of the option stand on the words of the value.
    const words = item?.firstElementChild as HTMLElement | null | undefined
    const value = trigger.querySelector('[data-slot="select-value"]')?.getBoundingClientRect()
    const rtl = getComputedStyle(trigger).direction === "rtl"
    const text = words && value ? within(words).left : 0
    const grows = !words || !value ? 0 : rtl ? value.right + (panel.offsetWidth - text - words.offsetWidth) - anchor.right : anchor.left - (value.left - text)
    Object.assign(box.style, { top: `${top}px`, height: `${height}px`, minWidth: `${anchor.width + grows}px` })
    const edge = (at: number) => `${Math.min(Math.max(at, MARGIN), Math.max(MARGIN, view.innerWidth - MARGIN - box.offsetWidth))}px`
    if (rtl) box.style.right = edge(view.innerWidth - anchor.right - grows)
    else box.style.left = edge(anchor.left - grows)
    this.viewport()!.nativeElement.scrollTop = hidden
  }

  protected measure() {
    const viewport = this.viewport()?.nativeElement
    if (!viewport) return
    const room = viewport.scrollHeight - viewport.clientHeight
    this.above.set(room > 0 && viewport.scrollTop > 0)
    this.below.set(Math.ceil(viewport.scrollTop) < room)
  }
  protected scroll(direction: 1 | -1) {
    this.scrolling ??= setInterval(() => {
      this.viewport()!.nativeElement.scrollTop += direction * (this.enabled()[0]?.element.offsetHeight ?? 0)
    }, 50)
  }
  protected stopScroll() {
    clearInterval(this.scrolling)
    this.scrolling = undefined
  }

  protected keydown(event: KeyboardEvent) {
    if (event.defaultPrevented) return
    // The list is not part of the page's Tab order.
    if (event.key === "Tab") return event.preventDefault()
    const items = this.enabled()
    const current = items.find((item) => item.element === event.target)
    if (isLetter(event)) {
      const found = this.typeahead.find(event.key, items, current, (item) => item.label())
      if (found) this.focus(found)
      return
    }
    const at = current ? items.indexOf(current) : -1
    const last = items.length - 1
    let to: number
    if (event.key === "Home") to = 0
    else if (event.key === "End") to = last
    else if (event.key === "ArrowDown") to = Math.min(at + 1, last)
    else if (event.key === "ArrowUp") to = at < 0 ? last : Math.max(at - 1, 0)
    else return
    event.preventDefault()
    this.focus(items[to])
  }
}

@Component({
  selector: "[wwSelectItem]",
  imports: [Icon],
  template: `<span #text [id]="textId"><ng-content /></span>@if (chosen()) {<span data-slot="select-indicator" aria-hidden="true" [class]="indicatorClasses"><svg [wwIcon]="IconCheck" size="16"></svg></span>}`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "option",
    "[attr.tabindex]": "disabled() ? null : -1",
    "[attr.aria-labelledby]": "textId",
    "[attr.aria-selected]": "chosen() && highlighted()",
    "[attr.aria-disabled]": "disabled() || null",
    "[attr.data-state]": "chosen() ? 'checked' : 'unchecked'",
    "[attr.data-highlighted]": "highlighted() ? '' : null",
    "[attr.data-disabled]": "disabled() ? '' : null",
    "[class]": "classes()",
    "(focus)": "highlighted.set(true)",
    "(blur)": "highlighted.set(false)",
    "(pointermove)": "move($event)",
    "(pointerleave)": "leave()",
  },
})
export class SelectItem {
  /** What the Select holds once this option is picked. */
  readonly value = input.required<string>()
  readonly disabled = input(false, { transform: booleanAttribute })
  /** The words typeahead matches and the trigger shows, when the option holds more than its text. */
  readonly textValue = input<string>()
  readonly class = input<ClassValue>()

  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  private readonly select = inject(Select)
  private readonly content = inject(SelectContent)
  private readonly text = viewChild.required<ElementRef<HTMLElement>>("text")
  private readonly words = signal("")
  readonly label = computed(() => (this.textValue() ?? this.words()).replace(/\s+/g, " ").trim())
  protected readonly textId = useId("select-item")
  protected readonly highlighted = signal(false)
  protected readonly chosen = computed(() => this.select.value() === this.value())
  protected readonly classes = computed(() => cn(selectItemClassName, this.class()))
  protected readonly indicatorClasses = selectIndicatorClassName
  protected readonly IconCheck = IconCheck

  constructor() {
    const { select, content, element } = this
    const destroyRef = inject(DestroyRef)
    useSlot("select-item")
    select.collection.join(this)
    effect((onCleanup) => {
      const disabled = this.disabled()
      onCleanup(select.agent.bridge.registerItem({ value: this.value(), disabled, element: () => element, label: this.label }))
    })
    // The option's words, read from the page once they are drawn and again when they change, as with another language.
    afterNextRender(() => {
      const text = this.text().nativeElement
      const read = () => this.words.set(text.textContent ?? "")
      read()
      const observer = new MutationObserver(read)
      observer.observe(text, { characterData: true, childList: true, subtree: true })
      destroyRef.onDestroy(() => observer.disconnect())
    })
    effect(() => {
      const [value, label] = [this.value(), this.label()]
      if (label && untracked(select.labels).get(value) !== label) select.labels.update((labels) => new Map(labels).set(value, label))
    })

    const choose = () => {
      if (!this.disabled()) select.pick(this.value())
    }
    let mouse = false
    listenAfterApp("pointerdown", (event) => {
      mouse = event.pointerType === "mouse"
    })
    // A mouse picks when it is let go, so a press on the trigger can end on an option.
    listenAfterApp("pointerup", (event) => {
      if (event.pointerType === "mouse") choose()
    })
    listenAfterApp("click", () => {
      if (!mouse) choose()
    })
    listenAfterApp("keydown", (event) => {
      if (event.key === "Enter" || (event.key === " " && !content.typeahead.typing())) {
        event.preventDefault()
        choose()
      }
    })
  }

  protected move(event: PointerEvent) {
    if (event.pointerType !== "mouse") return
    if (this.disabled()) this.content.focusPanel()
    else this.element.focus({ preventScroll: true })
  }
  protected leave() {
    if (this.highlighted()) this.content.focusPanel()
  }
}

/** Options under one heading. role="group", labelled by the wwSelectLabel inside it. */
@Directive({ selector: "[wwSelectGroup]", host: { role: "group", "[attr.aria-labelledby]": "labelId" } })
export class SelectGroup {
  readonly labelId = useId("select-label")

  constructor() {
    useSlot("select-group")
  }
}

@Directive({ selector: "[wwSelectLabel]", host: { "[attr.id]": "group.labelId" } })
export class SelectLabel extends StyledPart {
  protected readonly base = selectLabelClassName
  protected readonly group = inject(SelectGroup)

  constructor() {
    super()
    useSlot("select-label")
  }
}

/** Decorative (aria-hidden): the groups already tell assistive tech where one set of options ends. */
@Directive({ selector: "[wwSelectSeparator]", host: { "aria-hidden": "true" } })
export class SelectSeparator extends StyledPart {
  protected readonly base = selectSeparatorClassName

  constructor() {
    super()
    useSlot("select-separator")
  }
}
