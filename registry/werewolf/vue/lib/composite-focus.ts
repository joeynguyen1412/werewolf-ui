import { inject, onBeforeUnmount, onMounted, provide, watch, type InjectionKey, type Ref } from "vue"

/**
 * Lets a group that already moves focus with the arrow keys (Toolbar) tell a nested group (ToggleGroup) to leave the
 * keys to it, so the whole row keeps one Tab stop.
 */
const compositeFocusKey: InjectionKey<boolean> = Symbol("composite-focus")

export function provideCompositeFocus() {
  provide(compositeFocusKey, true)
}

export function useInsideCompositeFocus() {
  return inject(compositeFocusKey, false)
}

const FOCUSABLE = [
  "button:not([disabled])",
  "a[href]",
  "input:not([disabled]):not([type=hidden])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([disabled])",
].join(",")

const TEXT_INPUT = /^(?:text|search|email|url|tel|password|number)$/

function keepsArrowKeys(target: Element) {
  if (target instanceof HTMLTextAreaElement || (target as HTMLElement).isContentEditable) return true
  return target instanceof HTMLInputElement && TEXT_INPUT.test(target.type)
}

/** The item an arrow key, Home or End moves to, or null for any other key. */
export function compositeStep(
  current: number,
  count: number,
  key: string,
  { orientation, loop, dir }: { orientation: "horizontal" | "vertical"; loop: boolean; dir: "ltr" | "rtl" },
): number | null {
  if (count <= 0) return null
  if (key === "Home") return 0
  if (key === "End") return count - 1
  const forward = orientation === "vertical" ? "ArrowDown" : dir === "rtl" ? "ArrowLeft" : "ArrowRight"
  const back = orientation === "vertical" ? "ArrowUp" : dir === "rtl" ? "ArrowRight" : "ArrowLeft"
  const step = key === forward ? 1 : key === back ? -1 : null
  if (step === null) return null
  const next = current + step
  if (next < 0 || next >= count) return loop ? (next + count) % count : current
  return next
}

export type CompositeFocusOptions = {
  orientation: () => "horizontal" | "vertical"
  loop: () => boolean
  /** Read from the container's computed direction when it returns undefined. */
  dir: () => "ltr" | "rtl" | undefined
}

/**
 * One Tab stop for a container of arbitrary focusable children (a toolbar of buttons, toggles and toggle groups): the
 * arrow keys, Home and End move focus between them in DOM order, the last focused one keeps `tabindex=0` and the rest
 * get -1. Text fields keep their own arrow keys.
 */
export function useCompositeFocus(container: Ref<HTMLElement | null>, options: CompositeFocusOptions) {
  let active: Element | null = null

  const items = () => {
    const root = container.value
    if (!root) return []
    return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (item) =>
        item.closest("[data-composite-focus]") === root &&
        item.getAttribute("aria-disabled") !== "true" &&
        !item.hasAttribute("data-composite-skip"),
    )
  }

  const sync = () => {
    const list = items()
    if (list.length === 0) return
    const current = list.find((item) => item === active) ?? list[0]
    active = current
    for (const item of list) item.tabIndex = item === current ? 0 : -1
  }

  let observer: MutationObserver | undefined
  onMounted(() => {
    watch(
      container,
      (root) => {
        observer?.disconnect()
        observer = undefined
        sync()
        if (!root || typeof MutationObserver === "undefined") return
        observer = new MutationObserver(sync)
        observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "aria-disabled"] })
      },
      { immediate: true, flush: "post" },
    )
  })
  onBeforeUnmount(() => observer?.disconnect())

  const onFocus = (event: FocusEvent) => {
    const list = items()
    const target = list.find((item) => item === event.target || item.contains(event.target as Node))
    if (!target || target === active) return
    active = target
    for (const item of list) item.tabIndex = item === target ? 0 : -1
  }

  const onKeydown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    const target = event.target as Element
    if (keepsArrowKeys(target)) return
    const list = items()
    const index = list.findIndex((item) => item === target || item.contains(target))
    if (index === -1) return
    const dir = options.dir() ?? (container.value && (getComputedStyle(container.value).direction || container.value.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir")) === "rtl" ? "rtl" : "ltr")
    const next = compositeStep(index, list.length, event.key, { orientation: options.orientation(), loop: options.loop(), dir })
    if (next === null) return
    event.preventDefault()
    if (next === index) return
    active = list[next]
    for (const item of list) item.tabIndex = item === list[next] ? 0 : -1
    list[next].focus()
  }

  return { onFocus, onKeydown }
}
