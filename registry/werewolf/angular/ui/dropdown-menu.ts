import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, TemplateRef, afterNextRender, booleanAttribute, computed, contentChild, effect, inject, input, model, numberAttribute, output, signal, untracked, viewChild, type Signal } from "@angular/core"
import type { ReferenceElement } from "@floating-ui/dom"
import IconCheck from "@tabler/icons-angular/icons/IconCheck"
import IconChevronRight from "@tabler/icons-angular/icons/IconChevronRight"

import { menuControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Layer, OVERLAY_ROOT, Portal, isOnTheWay, overlayEvent, useFloating, useFocusScope, useModalPage, usePlainButton, type Align, type OverlayEvent, type Side } from "@/registry/werewolf/angular/lib/overlay"
import { Part, Rest, StyledPart, listenAfterApp, useSlot, type ClassValue } from "@/registry/werewolf/angular/lib/part"
import { isLetter, useTypeahead } from "@/registry/werewolf/angular/lib/typeahead"
import { Kbd } from "@/registry/werewolf/angular/ui/kbd"
import { cn } from "@/registry/werewolf/lib/utils"

export { Portal }

// Token bindings mirror components/dropdown-menu.spec.json. A list of actions on the same raised surface as Select's
// list, with items of the same height, corners and highlight, so menus and selects read as one family. A long menu
// scrolls inside the screen minus spacing-sm at the top and bottom, the margin it keeps from the edges.
export const dropdownMenuContentClassName = [
  "z-popover min-w-48 max-h-[calc(100dvh-2*var(--spacing-sm))] overflow-y-auto",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xs font-sans text-text-primary shadow-med",
  "outline-hidden",
  // Fades and scales in on open, only when the user allows motion; otherwise it fades in. It leaves the same way,
  // faster (duration-fast, ease-exit). It grows from the edge that faces the trigger.
  "transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale",
  "data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left",
].join(" ")

// One row per action: the md control height (32px on mouse, 36px on touch), item corners (concentric with the menu),
// the neutral hover overlay on the item under the pointer or the arrow keys. Icons are 16px in the primary icon color,
// before the label.
export const dropdownMenuItemClassName = [
  "relative flex h-element-md w-full cursor-default items-center gap-sm select-none",
  "rounded-item px-sm text-sm text-text-primary",
  "outline-hidden data-highlighted:overlay-hover",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-primary",
  "data-disabled:pointer-events-none data-disabled:text-text-disabled data-disabled:[&_svg]:text-icon-disabled",
].join(" ")

// A destructive action: danger text and icon on the same neutral highlight (the row is not a solid).
export const dropdownMenuItemDestructiveClassName = "text-text-danger [&_svg]:text-text-danger"

// Lines the text up with items that have a leading icon or a check: 16px icon plus gap-sm, after px-sm.
export const dropdownMenuInsetClassName = "ps-2xl"

// The check or dot of a checkbox or radio item, in the 16px slot before the label.
export const dropdownMenuIndicatorClassName = "pointer-events-none absolute start-sm flex size-icon-md items-center justify-center text-icon-primary"

// A 6px dot in the indicator's color, like RadioGroup's.
export const dropdownMenuRadioDotClassName = "size-1.5 rounded-full bg-current"

// The heading of a group: one step smaller than an item, secondary text, not focusable.
export const dropdownMenuLabelClassName = "flex h-element-sm items-center px-sm text-xs font-medium text-text-secondary"

// A line between groups, across the full menu: -mx-xs cancels the menu padding.
export const dropdownMenuSeparatorClassName = "-mx-xs my-xs border-t border-border"

// An item that opens a submenu: an item that stays highlighted while its submenu is open, with a chevron at the end in
// the secondary icon color. The chevron points the other way in right-to-left text, where submenus open to the left.
export const dropdownMenuSubTriggerClassName = [
  "data-[state=open]:overlay-hover",
  "*:data-[slot=dropdown-menu-sub-icon]:text-icon-secondary",
].join(" ")

// spacing-xs (4px) between the trigger and the menu, spacing-sm (8px) from the edge of the screen.
export const DROPDOWN_MENU_SIDE_OFFSET = 4

export const DROPDOWN_MENU_COLLISION_PADDING = 8

// A submenu opens spacing-xs (4px) beside its item, moved up by the menu's padding and border (4px + 1px) so its first
// item lines up with the item that opened it.
export const DROPDOWN_MENU_SUB_SIDE_OFFSET = 4

export const DROPDOWN_MENU_SUB_ALIGN_OFFSET = -5

const SUB_OPEN_DELAY = 100

/** One menu: the DropdownMenu itself, or a submenu in it. */
export abstract class MenuLevel {
  abstract readonly open: Signal<boolean>
  abstract readonly root: DropdownMenu
  readonly trigger = signal<HTMLElement | null>(null)
  readonly contentId = useId("menu")
  /** The keyboard opened it, so the first item takes focus instead of the menu itself. */
  viaKeyboard = false

  abstract setOpen(open: boolean): void
}

/**
 * Holds a trigger and its menu, and draws nothing of its own:
 * `<ng-container wwDropdownMenu><button wwButton wwDropdownMenuTrigger>Actions</button><ww-dropdown-menu-content *wwPortal>…</ww-dropdown-menu-content></ng-container>`.
 */
@Directive({
  selector: "[wwDropdownMenu]",
  providers: [
    { provide: OVERLAY_ROOT, useExisting: DropdownMenu },
    { provide: MenuLevel, useExisting: DropdownMenu },
  ],
})
export class DropdownMenu extends MenuLevel {
  /** [(open)] opens and closes it from the app. Its trigger and Escape write back to it. */
  readonly open = model(false)
  /**
   * While open, the rest of the page is hidden from assistive tech and cannot scroll, and presses outside only close the
   * menu.
   */
  readonly modal = input(true, { transform: booleanAttribute })
  readonly dir = input<"ltr" | "rtl">()

  readonly root = this
  /** What the data-slot of each part starts with. */
  readonly slot: string = "dropdown-menu"
  /** What the menu opens next to. */
  readonly anchor: Signal<ReferenceElement | null> = this.trigger
  readonly returnTo: Signal<HTMLElement | null> = this.trigger

  /** True when closed by Tab in a non-modal menu so focus moves on rather than returning to the trigger. */
  tabbedOut = false
  readonly onClose = new Set<() => void>()

  setOpen(open: boolean) {
    if (open) this.tabbedOut = false
    this.open.set(open)
    if (!open) for (const fn of this.onClose) fn()
  }
}

/** Opens on press, so the menu is already there when the button is released, on Enter or Space, and on ArrowDown. */
@Directive({
  selector: "[wwDropdownMenuTrigger]",
  host: {
    "aria-haspopup": "menu",
    "[attr.id]": "id()",
    "[attr.aria-expanded]": "menu.open()",
    "[attr.aria-controls]": "menu.open() ? menu.contentId : null",
    "[attr.data-state]": "menu.open() ? 'open' : 'closed'",
    "[attr.data-disabled]": "disabled() ? '' : null",
    "[attr.disabled]": "disabled() ? '' : null",
  },
})
export class DropdownMenuTrigger {
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly idInput = input<string>(undefined, { alias: "id" })

  protected readonly menu = inject(DropdownMenu)
  private readonly ownId = useId("menu-trigger")
  protected readonly id = computed(() => this.idInput() ?? this.ownId)

  constructor() {
    const { menu } = this
    const element = usePlainButton()
    useSlot("dropdown-menu-trigger")
    menu.trigger.set(element)
    listenAfterApp("pointerdown", (event) => {
      if (this.disabled() || event.button !== 0 || event.ctrlKey) return
      // Without this the press would move focus to the button once the menu has it.
      if (!menu.open()) event.preventDefault()
      menu.viaKeyboard = false
      menu.setOpen(!menu.open())
    })
    listenAfterApp("keydown", (event) => {
      if (this.disabled() || !["Enter", " ", "ArrowDown"].includes(event.key)) return
      // Space would scroll the page, and Enter would press the item that takes focus.
      event.preventDefault()
      menu.viaKeyboard = true
      menu.setOpen(event.key === "ArrowDown" || !menu.open())
    })
    useAgentControl(() => {
      const control = menuControl({ open: menu.open(), surface: () => (menu.open() ? element.ownerDocument.getElementById(menu.contentId) : null), trigger: () => element, owner: null })
      return { ...control, actions: { ...control.actions, open: () => menu.setOpen(true) } }
    })
  }
}

/** The panel of a menu or a submenu: its items, the arrow keys, and typing to find an item. */
@Directive()
export abstract class MenuPanelPart extends Part {
  readonly collisionPadding = input(DROPDOWN_MENU_COLLISION_PADDING, { transform: numberAttribute })
  readonly avoidCollisions = input(true, { transform: booleanAttribute })
  /** Arrow keys wrap from the last item to the first. Default false. */
  readonly loop = input(false, { transform: booleanAttribute })

  readonly menu = inject(MenuLevel)
  protected readonly panel = viewChild.required<ElementRef<HTMLElement>>("panel")
  protected readonly dataState = () => (this.menu.open() ? "open" : "closed")
  /** Where the pointer left a submenu's trigger, while it may still be on its way to that submenu. */
  onTheWay: { from: { x: number; y: number }; to: HTMLElement } | null = null
  readonly typeahead = useTypeahead()
  private wayTimer: ReturnType<typeof setTimeout> | undefined

  constructor() {
    super()
    inject(DestroyRef).onDestroy(() => clearTimeout(this.wayTimer))
  }

  private items() {
    const panel = this.panel().nativeElement
    return Array.from(panel.querySelectorAll<HTMLElement>("[role^=menuitem]")).filter((item) => !item.hasAttribute("data-disabled"))
  }

  focusPanel() {
    this.panel().nativeElement.focus({ preventScroll: true })
  }
  focusFirst() {
    this.items()[0]?.focus()
  }

  /** The pointer left the trigger of an open submenu: items it crosses on the way there stay as they are. */
  leaveFor(to: HTMLElement, from: { x: number; y: number }) {
    clearTimeout(this.wayTimer)
    this.onTheWay = { from, to }
    this.wayTimer = setTimeout(() => (this.onTheWay = null), 300)
  }
  isPassing(event: PointerEvent) {
    const way = this.onTheWay
    return way !== null && way.to.isConnected && isOnTheWay({ x: event.clientX, y: event.clientY }, way.from, way.to.getBoundingClientRect())
  }

  protected keydown(event: KeyboardEvent) {
    if (event.defaultPrevented) return
    if (event.key === "Tab") {
      if (this.menu.root.modal()) return event.preventDefault()
      // A non-modal menu is portaled to body; from a trigger inside a dialog, Tab continues from that trigger.
      this.menu.root.tabbedOut = true
      const trigger = this.menu.root.trigger()
      this.menu.root.setOpen(false)
      if (trigger?.closest('[role="dialog"], [role="alertdialog"]')) trigger.focus({ preventScroll: true })
      return
    }
    const items = this.items()
    const target = event.target as HTMLElement
    if (isLetter(event)) this.typeahead.find(event.key, items, target, (item) => item.dataset["textValue"] ?? item.textContent ?? "")?.focus()

    const current = items.indexOf(target)
    const last = items.length - 1
    let to: number
    if (event.key === "Home" || event.key === "PageUp") to = 0
    else if (event.key === "End" || event.key === "PageDown") to = last
    else if (event.key === "ArrowDown") to = current < last ? current + 1 : this.loop() ? 0 : last
    else if (event.key === "ArrowUp") to = current < 0 ? last : current > 0 ? current - 1 : this.loop() ? last : 0
    else return
    event.preventDefault()
    items[to]?.focus()
  }
}

/** The menu, drawn at the end of the page while it is open. Write it with `*wwPortal`. */
@Component({
  selector: "ww-dropdown-menu-content, ww-context-menu-content",
  imports: [Rest],
  template: `
    <div
      #panel
      role="menu"
      tabindex="-1"
      aria-orientation="vertical"
      [id]="menu.contentId"
      [attr.dir]="menu.root.dir()"
      [attr.data-slot]="menu.root.slot + '-content'"
      [attr.data-state]="dataState()"
      [attr.aria-labelledby]="labelledBy()"
      [class]="classes()"
      [wwRest]="rest"
      (keydown)="keydown($event)"
      (contextmenu)="$event.preventDefault()"
    ><ng-content /></div>
  `,
  providers: [Layer, { provide: MenuPanelPart, useExisting: DropdownMenuContent }],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DropdownMenuContent extends MenuPanelPart {
  readonly side = input<Side>("bottom")
  readonly align = input<Align>("start")
  readonly sideOffset = input(undefined, { transform: (value: unknown) => (value === undefined ? undefined : numberAttribute(value)) })
  readonly alignOffset = input(0, { transform: numberAttribute })
  /** A press, or focus, landed outside the menu. preventDefault() keeps it open. */
  readonly interactOutside = output<OverlayEvent<PointerEvent | FocusEvent>>()
  /** The menu is closing and focus goes back to the trigger. preventDefault() leaves that to you. */
  readonly closeAutoFocus = output<Event>()

  private readonly atPointer = this.menu.root.slot === "context-menu"
  protected readonly labelledBy = () => (this.atPointer || "aria-label" in this.rest ? null : this.menu.trigger()?.id)
  protected readonly classes = computed(() => cn(dropdownMenuContentClassName, this.class()))

  constructor() {
    super()
    const { root } = this.menu
    const layer = inject(Layer)
    const element = () => this.panel().nativeElement
    let returns = true
    layer.listen({
      element,
      modal: root.modal,
      open: root.open,
      escape: (event) => {
        event.preventDefault()
        root.setOpen(false)
        layer.release()
      },
      outside: (event) => {
        if (root.modal() && event.type === "focusin") return
        const press = overlayEvent(event)
        this.interactOutside.emit(press)
        if (press.defaultPrevented) return
        const pointer = event as PointerEvent
        const rightClick = event.type === "pointerdown" && (pointer.button === 2 || (pointer.button === 0 && pointer.ctrlKey))
        if (root.modal() && event.type === "pointerdown" && pointer.pointerType !== "touch") event.preventDefault()
        returns = root.modal() && !(this.menu.root.slot === "dropdown-menu" && rightClick)
        root.setOpen(false)
        layer.release()
      },
    })
    const scope = useFocusScope(layer, element, {
      trapped: () => root.modal() && root.open(),
      onOpen: (event) => {
        event.preventDefault()
        this.focusPanel()
        if (root.viaKeyboard) this.focusFirst()
      },
      returnTo: () => !root.tabbedOut && returns && root.returnTo(),
    })
    const close = () => {
      layer.release()
      scope.release()
    }
    root.onClose.add(close)
    inject(DestroyRef).onDestroy(() => root.onClose.delete(close))
    effect(() => {
      if (!root.open()) close()
    })
    useModalPage(element, root.modal)
    useFloating({
      anchor: root.anchor,
      content: element,
      side: () => (this.atPointer ? "bottom" : this.side()),
      align: () => (this.atPointer ? "start" : this.align()),
      sideOffset: () => this.sideOffset() ?? (this.atPointer ? 0 : DROPDOWN_MENU_SIDE_OFFSET),
      alignOffset: this.alignOffset,
      collisionPadding: this.collisionPadding,
      avoidCollisions: this.avoidCollisions,
      mayCover: true,
    })
    effect(() => {
      if (root.open()) return
      const event = new Event("closeautofocus", { cancelable: true })
      untracked(() => this.closeAutoFocus.emit(event))
      if (event.defaultPrevented) returns = false
    })
  }
}

/** What every item shares: the pointer and the arrow keys highlight it by giving it focus. */
@Directive({
  host: {
    tabindex: "-1",
    "[attr.data-highlighted]": "highlighted() ? '' : null",
    "[attr.data-disabled]": "disabled() ? '' : null",
    "[attr.aria-disabled]": "disabled() || null",
    "[attr.data-text-value]": "textValue()",
    "(pointermove)": "move($event)",
    "(pointerleave)": "leave($event)",
    "(focus)": "highlighted.set(true)",
    "(blur)": "highlighted.set(false)",
  },
})
export abstract class MenuItemPart {
  readonly class = input<ClassValue>()
  readonly disabled = input(false, { transform: booleanAttribute })
  /** What typing finds this item by, where its text is not enough. */
  readonly textValue = input<string>()

  protected readonly highlighted = signal(false)
  protected readonly parent = inject(MenuPanelPart)
  protected readonly root = this.parent.menu.root
  protected readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement

  constructor() {
    // An item that is a button never submits the form around it.
    usePlainButton()
    listenAfterApp("click", (event) => {
      if (!this.disabled()) this.choose(event)
    })
    listenAfterApp("keydown", (event) => {
      if (this.disabled() || (event.key !== "Enter" && event.key !== " ")) return
      // A space that is part of what is being typed is not a press.
      if (event.key === " " && this.parent.typeahead.typing()) return
      event.preventDefault()
      this.element.click()
    })
    // Press the trigger, drag to an item and let go: that chooses it too.
    let pressed = false
    listenAfterApp("pointerdown", () => {
      pressed = true
    })
    listenAfterApp("pointerup", () => {
      if (!pressed && !this.disabled()) this.element.click()
      pressed = false
    })
  }

  protected abstract choose(event: MouseEvent): void

  protected move(event: PointerEvent) {
    if (event.pointerType !== "mouse" || this.parent.isPassing(event)) return
    if (this.disabled()) this.parent.focusPanel()
    else this.element.focus({ preventScroll: true })
  }
  protected leave(event: PointerEvent) {
    if (event.pointerType === "mouse" && !this.parent.isPassing(event)) this.parent.focusPanel()
  }
}

/** An item that does something and closes the menu. */
@Directive()
export abstract class MenuChoicePart extends MenuItemPart {
  /** The item was chosen. preventDefault() keeps the menu open. */
  readonly select = output<Event>()

  protected choose() {
    const event = new CustomEvent("menuitemselect", { cancelable: true })
    this.pick()
    this.select.emit(event)
    if (!event.defaultPrevented) this.root.setOpen(false)
  }
  protected pick() {}
}

/**
 * `<div wwDropdownMenuItem (select)="rename()">Rename</div>`, or on a link of your own: `<a wwDropdownMenuItem href="/team">`.
 * An `<ng-template #leadingIcon>` holds an icon at the start.
 */
@Component({
  selector: "[wwDropdownMenuItem], [wwContextMenuItem]",
  imports: [NgTemplateOutlet, Kbd],
  template: `<ng-container [ngTemplateOutlet]="leadingIcon() ?? null" /><ng-content />@if (shortcut()) {<span data-slot="dropdown-menu-shortcut" [class]="shortcutClasses"><kbd wwKbd size="sm">{{ shortcut() }}</kbd></span>}`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: "menuitem", "[attr.data-destructive]": "destructive() || null", "[class]": "classes()" },
})
export class DropdownMenuItem extends MenuChoicePart {
  /** Danger text: an action that deletes or can't be undone. Confirm it with an AlertDialog. */
  readonly destructive = input(false, { transform: booleanAttribute })
  /** Lines the label up with items that have an icon or a check. */
  readonly inset = input(false, { transform: booleanAttribute })
  /** The keyboard shortcut at the end: "⌘C". The shortcut itself is the app's to handle. */
  readonly shortcut = input<string>()
  /** An icon at the start. */
  readonly leadingIcon = contentChild("leadingIcon", { read: TemplateRef, descendants: false })

  protected readonly classes = computed(() => cn(dropdownMenuItemClassName, this.destructive() && dropdownMenuItemDestructiveClassName, this.inset() && dropdownMenuInsetClassName, this.class()))
  protected readonly shortcutClasses = "ms-auto ps-lg"

  constructor() {
    super()
    useSlot(`${this.root.slot}-item`)
  }
}

/** An option that is on or off: bind it with [(checked)]. The check's place is kept when it is off, so labels line up. */
@Component({
  selector: "[wwDropdownMenuCheckboxItem], [wwContextMenuCheckboxItem]",
  imports: [Icon],
  template: `<span [class]="indicatorClasses">@if (checked() || indeterminate()) {<svg [wwIcon]="IconCheck" size="16"></svg>}</span><ng-content />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "menuitemcheckbox",
    "[attr.aria-checked]": "indeterminate() ? 'mixed' : checked()",
    "[attr.data-state]": "indeterminate() ? 'indeterminate' : checked() ? 'checked' : 'unchecked'",
    "[class]": "classes()",
  },
})
export class DropdownMenuCheckboxItem extends MenuChoicePart {
  readonly checked = model(false)
  readonly indeterminate = model(false)

  protected readonly classes = computed(() => cn(dropdownMenuItemClassName, dropdownMenuInsetClassName, this.class()))
  protected readonly indicatorClasses = dropdownMenuIndicatorClassName
  protected readonly IconCheck = IconCheck

  constructor() {
    super()
    useSlot(`${this.root.slot}-checkbox-item`)
  }

  protected override pick() {
    this.checked.set(this.indeterminate() || !this.checked())
    this.indeterminate.set(false)
  }
}

/** Holds radio items, one of them on: bind it with [(value)]. */
@Directive({ selector: "[wwDropdownMenuRadioGroup], [wwContextMenuRadioGroup]", host: { role: "group" } })
export class DropdownMenuRadioGroup {
  readonly value = model<string>()

  constructor() {
    useSlot(`${inject(MenuPanelPart).menu.root.slot}-radio-group`)
  }
}

@Component({
  selector: "[wwDropdownMenuRadioItem], [wwContextMenuRadioItem]",
  template: `<span [class]="indicatorClasses">@if (checked()) {<span [class]="dotClasses"></span>}</span><ng-content />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: "menuitemradio", "[attr.aria-checked]": "checked()", "[attr.data-state]": "checked() ? 'checked' : 'unchecked'", "[class]": "classes()" },
})
export class DropdownMenuRadioItem extends MenuChoicePart {
  readonly value = input.required<string>()

  private readonly group = inject(DropdownMenuRadioGroup)
  protected readonly checked = computed(() => this.group.value() === this.value())
  protected readonly classes = computed(() => cn(dropdownMenuItemClassName, dropdownMenuInsetClassName, this.class()))
  protected readonly indicatorClasses = dropdownMenuIndicatorClassName
  protected readonly dotClasses = dropdownMenuRadioDotClassName

  constructor() {
    super()
    useSlot(`${this.root.slot}-radio-item`)
  }

  protected override pick() {
    this.group.value.set(this.value())
  }
}

@Directive({ selector: "[wwDropdownMenuGroup], [wwContextMenuGroup]", host: { role: "group" } })
export class DropdownMenuGroup {
  constructor() {
    useSlot(`${inject(MenuPanelPart).menu.root.slot}-group`)
  }
}

@Directive({ selector: "[wwDropdownMenuLabel], [wwContextMenuLabel]" })
export class DropdownMenuLabel extends StyledPart {
  readonly inset = input(false, { transform: booleanAttribute })
  protected readonly base = () => [dropdownMenuLabelClassName, this.inset() && dropdownMenuInsetClassName]

  constructor() {
    super()
    useSlot(`${inject(MenuPanelPart).menu.root.slot}-label`)
  }
}

@Directive({ selector: "[wwDropdownMenuSeparator], [wwContextMenuSeparator]", host: { role: "separator", "aria-orientation": "horizontal" } })
export class DropdownMenuSeparator extends StyledPart {
  protected readonly base = dropdownMenuSeparatorClassName

  constructor() {
    super()
    useSlot(`${inject(MenuPanelPart).menu.root.slot}-separator`)
  }
}

/** A keyboard shortcut beside your own content. An item's `shortcut` draws one by itself. */
@Component({
  selector: "span[wwDropdownMenuShortcut], span[wwContextMenuShortcut]",
  imports: [Kbd],
  template: `<kbd wwKbd size="sm"><ng-content /></kbd>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DropdownMenuShortcut extends StyledPart {
  protected readonly base = "ms-auto ps-lg"

  constructor() {
    super()
    useSlot(`${inject(MenuPanelPart).menu.root.slot}-shortcut`)
  }
}

/** Holds a submenu's trigger and its content, inside the menu it belongs to. */
@Directive({
  selector: "[wwDropdownMenuSub], [wwContextMenuSub]",
  providers: [
    { provide: OVERLAY_ROOT, useExisting: DropdownMenuSub },
    { provide: MenuLevel, useExisting: DropdownMenuSub },
  ],
})
export class DropdownMenuSub extends MenuLevel {
  /** [(open)] opens and closes it from the app. Its trigger and Escape write back to it. */
  readonly open = model(false)
  private readonly parent = inject(MenuPanelPart).menu
  readonly root = this.parent.root

  constructor() {
    super()
    effect(() => {
      if (!this.parent.open()) this.open.set(false)
    })
  }

  /** True when closed by Tab in a non-modal menu so focus moves on rather than returning to the trigger. */
  tabbedOut = false
  readonly onClose = new Set<() => void>()

  setOpen(open: boolean) {
    if (open) this.tabbedOut = false
    this.open.set(open)
    if (!open) for (const fn of this.onClose) fn()
  }
}

/** Opens a submenu on hover, on a press, and on the arrow key that points to it. */
@Component({
  selector: "[wwDropdownMenuSubTrigger], [wwContextMenuSubTrigger]",
  imports: [Icon, NgTemplateOutlet],
  template: `<ng-container [ngTemplateOutlet]="leadingIcon() ?? null" /><ng-content /><svg [wwIcon]="IconChevronRight" data-slot="dropdown-menu-sub-icon" size="16" class="ms-auto rtl:rotate-180" aria-hidden="true"></svg>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "menuitem",
    "aria-haspopup": "menu",
    "[attr.id]": "id",
    "[attr.aria-expanded]": "sub.open()",
    "[attr.aria-controls]": "sub.open() ? sub.contentId : null",
    "[attr.data-state]": "sub.open() ? 'open' : 'closed'",
    "[class]": "classes()",
  },
})
export class DropdownMenuSubTrigger extends MenuItemPart {
  /** Lines the label up with items that have an icon or a check. */
  readonly inset = input(false, { transform: booleanAttribute })
  /** An icon at the start. */
  readonly leadingIcon = contentChild("leadingIcon", { read: TemplateRef, descendants: false })

  protected readonly sub = inject(DropdownMenuSub)
  protected readonly id = useId("menu-sub-trigger")
  protected readonly classes = computed(() => cn(dropdownMenuItemClassName, dropdownMenuSubTriggerClassName, this.inset() && dropdownMenuInsetClassName, this.class()))
  protected readonly IconChevronRight = IconChevronRight
  private timer: ReturnType<typeof setTimeout> | undefined

  constructor() {
    super()
    useSlot(`${this.root.slot}-sub-trigger`)
    this.sub.trigger.set(this.element)
    listenAfterApp("keydown", (event) => {
      const rtl = getComputedStyle(this.element).direction === "rtl"
      if (this.disabled() || event.key !== (rtl ? "ArrowLeft" : "ArrowRight")) return
      event.preventDefault()
      this.show(true)
    })
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer))
  }

  protected choose(event: MouseEvent) {
    // A press of Enter or Space is a click with no pointer behind it.
    this.show(event.detail === 0)
    if (event.detail) this.element.focus({ preventScroll: true })
  }
  protected override move(event: PointerEvent) {
    super.move(event)
    if (event.pointerType !== "mouse" || this.disabled() || this.sub.open() || this.timer !== undefined || this.parent.isPassing(event)) return
    this.timer = setTimeout(() => {
      this.timer = undefined
      this.show(false)
    }, SUB_OPEN_DELAY)
  }
  protected override leave(event: PointerEvent) {
    clearTimeout(this.timer)
    this.timer = undefined
    const panel = this.element.ownerDocument.getElementById(this.sub.contentId)
    if (event.pointerType === "mouse" && this.sub.open() && panel) this.parent.leaveFor(panel, { x: event.clientX, y: event.clientY })
    super.leave(event)
  }

  private show(viaKeyboard: boolean) {
    this.sub.viaKeyboard = viaKeyboard
    this.sub.setOpen(true)
  }
}

/** The submenu. Write it with `*wwPortal`, inside the wwDropdownMenuSub. */
@Component({
  selector: "ww-dropdown-menu-sub-content, ww-context-menu-sub-content",
  imports: [Rest],
  template: `
    <div
      #panel
      role="menu"
      tabindex="-1"
      aria-orientation="vertical"
      [id]="menu.contentId"
      [attr.dir]="menu.root.dir()"
      [attr.data-slot]="menu.root.slot + '-sub-content'"
      [attr.data-state]="dataState()"
      [attr.aria-labelledby]="menu.trigger()?.id"
      [class]="classes()"
      [wwRest]="rest"
      (keydown)="subKeydown($event)"
      (contextmenu)="$event.preventDefault()"
    ><ng-content /></div>
  `,
  providers: [Layer, { provide: MenuPanelPart, useExisting: DropdownMenuSubContent }],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DropdownMenuSubContent extends MenuPanelPart {
  readonly sideOffset = input(DROPDOWN_MENU_SUB_SIDE_OFFSET, { transform: numberAttribute })
  readonly alignOffset = input(DROPDOWN_MENU_SUB_ALIGN_OFFSET, { transform: numberAttribute })
  protected readonly classes = computed(() => cn(dropdownMenuContentClassName, this.class()))

  constructor() {
    super()
    const { menu } = this
    const element = () => this.panel().nativeElement
    const rtl = () => getComputedStyle(menu.trigger() ?? element()).direction === "rtl"
    inject(Layer).listen({
      element,
      escape: (event) => {
        event.preventDefault()
        menu.root.setOpen(false)
      },
      // Another item of the parent menu took focus. A press outside closes the whole menu, which the menu itself hears.
      outside: (event) => {
        if (event.type === "focusin" && event.target !== menu.trigger()) menu.setOpen(false)
      },
    })
    useFloating({
      anchor: menu.trigger,
      content: element,
      side: () => (rtl() ? "left" : "right"),
      align: () => "start",
      sideOffset: this.sideOffset,
      alignOffset: this.alignOffset,
      collisionPadding: this.collisionPadding,
      avoidCollisions: this.avoidCollisions,
      mayCover: true,
    })
    afterNextRender(() => {
      if (menu.viaKeyboard) this.focusFirst()
    })
  }

  protected subKeydown(event: KeyboardEvent) {
    const rtl = getComputedStyle(this.panel().nativeElement).direction === "rtl"
    if (event.key === (rtl ? "ArrowRight" : "ArrowLeft") && !event.defaultPrevented) {
      event.preventDefault()
      this.menu.setOpen(false)
      this.menu.trigger()?.focus()
    } else this.keydown(event)
  }
}
