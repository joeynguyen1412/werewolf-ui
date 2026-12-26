import { DestroyRef, Directive, ElementRef, booleanAttribute, computed, inject, input, numberAttribute, signal } from "@angular/core"
import type { ReferenceElement } from "@floating-ui/dom"

import { labelledName, menuControl, useAgentControl, type AgentMenuOwner } from "@/registry/werewolf/angular/lib/agent-control"
import { OVERLAY_ROOT, Portal } from "@/registry/werewolf/angular/lib/overlay"
import { StyledPart, listenAfterApp, useSlot } from "@/registry/werewolf/angular/lib/part"
import { DropdownMenu, MenuLevel } from "@/registry/werewolf/angular/ui/dropdown-menu"

export { Portal }

// The parts of a ContextMenu are those of a DropdownMenu: only what opens it differs.
export {
  DropdownMenuContent as ContextMenuContent,
  DropdownMenuItem as ContextMenuItem,
  DropdownMenuCheckboxItem as ContextMenuCheckboxItem,
  DropdownMenuRadioGroup as ContextMenuRadioGroup,
  DropdownMenuRadioItem as ContextMenuRadioItem,
  DropdownMenuGroup as ContextMenuGroup,
  DropdownMenuLabel as ContextMenuLabel,
  DropdownMenuSeparator as ContextMenuSeparator,
  DropdownMenuShortcut as ContextMenuShortcut,
  DropdownMenuSub as ContextMenuSub,
  DropdownMenuSubTrigger as ContextMenuSubTrigger,
  DropdownMenuSubContent as ContextMenuSubContent,
} from "@/registry/werewolf/angular/ui/dropdown-menu"

export const contextMenuTriggerClassName = "outline-hidden focus-visible:focus-ring select-none"

export type ContextMenuContext = {
  readonly open: boolean
  openAt: (x: number, y: number) => void
  readonly longPressDelay: number
  trigger: HTMLElement | undefined
}

const LONG_PRESS_MOVE_TOLERANCE = 8
const TOUCH_MENU_WINDOW = 1200

/**
 * Holds an area and the menu a right click there opens, and draws nothing of its own:
 * `<ng-container wwContextMenu><div wwContextMenuTrigger>…</div><ww-context-menu-content *wwPortal aria-label="File actions">…</ww-context-menu-content></ng-container>`.
 */
@Directive({
  selector: "[wwContextMenu]",
  providers: [
    { provide: DropdownMenu, useExisting: ContextMenu },
    { provide: OVERLAY_ROOT, useExisting: ContextMenu },
    { provide: MenuLevel, useExisting: ContextMenu },
  ],
})
export class ContextMenu extends DropdownMenu {
  /** How long a touch must rest before the menu opens, in ms. Default 500. */
  readonly longPressDelay = input(500, { transform: numberAttribute })

  override readonly slot = "context-menu"
  private readonly point = signal({ x: 0, y: 0 })
  override readonly anchor = computed<ReferenceElement>(() => {
    const { x, y } = this.point()
    return { getBoundingClientRect: () => ({ x, y, left: x, top: y, right: x + 1, bottom: y + 1, width: 1, height: 1 }), contextElement: this.trigger() ?? undefined }
  })

  openAt(x: number, y: number) {
    this.point.set({ x, y })
    this.open.set(true)
  }
}

/**
 * The area. A right click opens the menu at the pointer, Shift+F10 at its corner, and a touch that rests at the finger.
 * On a link, a button or a field inside it the browser's own menu stays.
 */
@Directive({
  selector: "[wwContextMenuTrigger]",
  host: {
    // No text selection or callout under a finger that is resting to open the menu.
    style: "-webkit-touch-callout: none; user-select: none",
    "[attr.data-disabled]": "disabled() || null",
    "[attr.aria-disabled]": "disabled() || null",
    "[attr.aria-haspopup]": "disabled() || row ? null : 'menu'",
    "[attr.aria-expanded]": "disabled() ? null : menu.open()",
    "[attr.tabindex]": "tabindex() ?? (disabled() ? null : 0)",
  },
})
export class ContextMenuTrigger extends StyledPart {
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly tabindex = input<number | string>()

  protected readonly base = contextMenuTriggerClassName
  protected readonly menu = inject(ContextMenu)
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  // ARIA allows aria-haspopup on no table row, only aria-expanded.
  protected readonly row = this.element.tagName === "TR"
  private timer: ReturnType<typeof setTimeout> | undefined
  private start: { x: number; y: number } | null = null
  private ignoreMenuUntil = 0

  constructor() {
    super()
    const { menu, element } = this
    useSlot("context-menu-trigger")
    menu.trigger.set(element)
    const leaves = (event: Event) => this.disabled() || (event.target as Element).closest("a, button, input, textarea, select, [contenteditable]:not([contenteditable=false])") !== null

    listenAfterApp("contextmenu", (event) => {
      if (this.disabled()) return
      // The browser sends its own once a long press has already opened the menu.
      if (Date.now() < this.ignoreMenuUntil) {
        event.preventDefault()
        this.ignoreMenuUntil = 0
        return
      }
      if (leaves(event)) return
      event.preventDefault()
      menu.viaKeyboard = false
      menu.openAt(event.clientX, event.clientY)
    })
    listenAfterApp("keydown", (event) => {
      if (leaves(event) || !((event.key === "F10" && event.shiftKey) || event.key === "ContextMenu")) return
      event.preventDefault()
      const box = element.getBoundingClientRect()
      menu.viaKeyboard = true
      menu.openAt(box.left, box.bottom)
    })
    listenAfterApp("pointerdown", (event) => {
      this.clear()
      if (event.pointerType !== "touch" || leaves(event)) return
      const { clientX: x, clientY: y } = event
      this.start = { x, y }
      this.timer = setTimeout(() => {
        this.clear()
        this.ignoreMenuUntil = Date.now() + TOUCH_MENU_WINDOW
        menu.viaKeyboard = false
        menu.openAt(x, y)
      }, Math.max(0, menu.longPressDelay()))
    })
    listenAfterApp("pointermove", (event) => {
      if (this.start && Math.hypot(event.clientX - this.start.x, event.clientY - this.start.y) > LONG_PRESS_MOVE_TOLERANCE) this.clear()
    })
    listenAfterApp("pointerup", () => this.clear())
    listenAfterApp("pointercancel", () => this.clear())
    inject(DestroyRef).onDestroy(() => this.clear())

    // For an agent the menu stands for this area, named by its aria-label, and opens by a right click on it, so the
    // handlers above decide as they do for a person.
    const owner: AgentMenuOwner = {
      kind: "contextmenu",
      name: () => labelledName(element) || "context menu",
      trigger: () => element,
      open: () => {
        const { left, top, width, height } = element.getBoundingClientRect()
        element.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: left + width / 2, clientY: top + height / 2 }))
      },
    }
    useAgentControl(() => menuControl({ open: menu.open(), surface: () => (menu.open() ? element.ownerDocument.getElementById(menu.contentId) : null), trigger: () => element, owner }))
  }

  private clear() {
    clearTimeout(this.timer)
    this.start = null
  }
}
