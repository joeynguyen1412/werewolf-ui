import { vi } from "vitest"

// jsdom has no layout and does not inherit CSS `direction` from `[dir]`. Stubs ResizablePanelGroup bounding boxes
// (400x200, scaled for nested panels) and `getComputedStyle(el).direction` so shared scenarios behave identically in
// jsdom and Chromium.
const GROUP = '[data-slot="resizable-panel-group"]'
const PANEL = '[data-slot="resizable-panel"]'
const HANDLE = '[data-slot="resizable-handle"]'

function groupRect(group: HTMLElement): { width: number; height: number } {
  const parentPanel = group.parentElement?.closest<HTMLElement>(PANEL)
  const parentGroup = parentPanel?.closest<HTMLElement>(GROUP)
  if (!parentPanel || !parentGroup) return { width: 400, height: 200 }
  const outer = groupRect(parentGroup)
  const share = (Number.parseFloat(parentPanel.style.flexGrow) || 100) / 100
  const vertical = parentGroup.getAttribute("data-orientation") === "vertical"
  return {
    width: vertical ? outer.width : outer.width * share,
    height: vertical ? outer.height * share : outer.height,
  }
}

export function stubResizableLayout(): () => void {
  const measure = Element.prototype.getBoundingClientRect
  const style = window.getComputedStyle.bind(window)
  Element.prototype.getBoundingClientRect = function (this: Element) {
    if (this.matches(GROUP)) {
      const { width, height } = groupRect(this as HTMLElement)
      return { x: 0, y: 0, top: 0, left: 0, right: width, bottom: height, width, height, toJSON() {} }
    }
    if (this.matches(HANDLE)) {
      return { x: 0, y: 0, top: 0, left: 0, right: 1, bottom: 200, width: 1, height: 200, toJSON() {} }
    }
    return measure.call(this)
  }
  const spy = vi.spyOn(window, "getComputedStyle").mockImplementation((element: Element, pseudo?: string | null) => {
    const computed = style(element, pseudo)
    const dir = element.closest?.('[dir="rtl"], [dir="ltr"]')?.getAttribute("dir")
    if (computed.direction === "rtl" || !dir) return computed
    return new Proxy(computed, {
      get(target, prop) {
        if (prop === "direction") return dir === "rtl" ? "rtl" : "ltr"
        const value = Reflect.get(target, prop, target)
        return typeof value === "function" ? value.bind(target) : value
      },
    })
  })
  return () => {
    Element.prototype.getBoundingClientRect = measure
    spy.mockRestore()
  }
}
