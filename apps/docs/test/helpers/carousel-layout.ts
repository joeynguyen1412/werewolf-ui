// jsdom has no layout or pointer capture. These stubs give Carousel's box/viewport real dimensions and implement
// setPointerCapture/hasPointerCapture so pointer drags work in jsdom across all four frameworks.
const BOX = "[data-carousel-box]"
const VIEWPORT = '[data-slot="carousel-viewport"]'
const ITEM = '[data-slot="carousel-item"]'
const HEIGHT = 225

function boxWidth(element: Element): number {
  const box = element.closest<HTMLElement>(BOX)
  const raw = box?.style.width
  const parsed = raw ? Number.parseFloat(raw) : Number.NaN
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 400
}

export function stubCarouselLayout(): () => void {
  const measure = Element.prototype.getBoundingClientRect
  const origSet = HTMLElement.prototype.setPointerCapture
  const origRelease = HTMLElement.prototype.releasePointerCapture
  const origHas = HTMLElement.prototype.hasPointerCapture
  const origInert = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "inert")
  const captured = new WeakMap<Element, Set<number>>()

  if (!origInert) {
    Object.defineProperty(HTMLElement.prototype, "inert", {
      configurable: true,
      get(this: HTMLElement) {
        return this.hasAttribute("inert")
      },
      set(this: HTMLElement, value: boolean) {
        if (value) this.setAttribute("inert", "")
        else this.removeAttribute("inert")
      },
    })
  }

  Element.prototype.getBoundingClientRect = function (this: Element) {
    if (this.matches(VIEWPORT) || this.matches(ITEM)) {
      const width = boxWidth(this)
      return { x: 0, y: 0, left: 0, top: 0, right: width, bottom: HEIGHT, width, height: HEIGHT, toJSON() {} } as DOMRect
    }
    return measure.call(this)
  }

  HTMLElement.prototype.setPointerCapture = function (pointerId: number) {
    let set = captured.get(this)
    if (!set) captured.set(this, (set = new Set()))
    set.add(pointerId)
  }
  HTMLElement.prototype.releasePointerCapture = function (pointerId: number) {
    captured.get(this)?.delete(pointerId)
  }
  HTMLElement.prototype.hasPointerCapture = function (pointerId: number) {
    return captured.get(this)?.has(pointerId) ?? false
  }

  return () => {
    Element.prototype.getBoundingClientRect = measure
    HTMLElement.prototype.setPointerCapture = origSet
    HTMLElement.prototype.releasePointerCapture = origRelease
    HTMLElement.prototype.hasPointerCapture = origHas
    if (origInert) Object.defineProperty(HTMLElement.prototype, "inert", origInert)
    else delete (HTMLElement.prototype as { inert?: boolean }).inert
  }
}
