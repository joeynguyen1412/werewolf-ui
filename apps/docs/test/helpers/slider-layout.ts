// jsdom has no layout or pointer capture. These stubs give Slider a 200px track and 20px thumbs matching the
// Chromium scenes, and implement setPointerCapture/hasPointerCapture so React and Vue slider drags work in jsdom.
const TRACK = '[data-slot="slider"]'
const THUMB = '[role="slider"]'
const TRACK_LENGTH = 200
const TRACK_THICKNESS = 20
const THUMB_SIZE = 20

function isRtl(root: Element): boolean {
  const dirEl = root.closest("[dir]")
  if (dirEl) return dirEl.getAttribute("dir") === "rtl"
  return document.documentElement.getAttribute("dir") === "rtl"
}

export function stubSliderLayout(): () => void {
  const measure = Element.prototype.getBoundingClientRect
  const origSet = HTMLElement.prototype.setPointerCapture
  const origRelease = HTMLElement.prototype.releasePointerCapture
  const origHas = HTMLElement.prototype.hasPointerCapture
  const origClientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth")
  const origClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight")
  const origOffsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetWidth")
  const origOffsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight")

  const captured = new WeakMap<Element, Set<number>>()

  Element.prototype.getBoundingClientRect = function (this: Element) {
    if (this.matches(TRACK)) {
      const vertical = this.getAttribute("data-orientation") === "vertical"
      const width = vertical ? TRACK_THICKNESS : TRACK_LENGTH
      const height = vertical ? TRACK_LENGTH : TRACK_THICKNESS
      return { x: 0, y: 0, left: 0, top: 0, right: width, bottom: height, width, height, toJSON() {} } as DOMRect
    }
    if (this.matches(THUMB)) {
      const root = this.closest(TRACK)
      if (root) {
        const vertical = root.getAttribute("data-orientation") === "vertical"
        const min = Number(this.getAttribute("aria-valuemin") ?? 0)
        const max = Number(this.getAttribute("aria-valuemax") ?? 100)
        const val = Number(this.getAttribute("aria-valuenow") ?? min)
        const fraction = max === min ? 0 : Math.min(1, Math.max(0, (val - min) / (max - min)))
        const half = THUMB_SIZE / 2
        const travel = TRACK_LENGTH - THUMB_SIZE
        if (vertical) {
          const cy = TRACK_LENGTH - half - fraction * travel
          const top = cy - half
          return { x: 0, y: top, left: 0, top, right: THUMB_SIZE, bottom: top + THUMB_SIZE, width: THUMB_SIZE, height: THUMB_SIZE, toJSON() {} } as DOMRect
        }
        const rtl = isRtl(root)
        const cx = rtl ? TRACK_LENGTH - half - fraction * travel : half + fraction * travel
        const left = cx - half
        return { x: left, y: 0, left, top: 0, right: left + THUMB_SIZE, bottom: THUMB_SIZE, width: THUMB_SIZE, height: THUMB_SIZE, toJSON() {} } as DOMRect
      }
    }
    return measure.call(this)
  }

  for (const prop of ["clientWidth", "clientHeight", "offsetWidth", "offsetHeight"] as const) {
    const orig = { clientWidth: origClientWidth, clientHeight: origClientHeight, offsetWidth: origOffsetWidth, offsetHeight: origOffsetHeight }[prop]
    Object.defineProperty(HTMLElement.prototype, prop, {
      configurable: true,
      get(this: HTMLElement) {
        if (this.matches?.(THUMB)) return THUMB_SIZE
        if (this.matches?.(TRACK)) {
          const vertical = this.getAttribute("data-orientation") === "vertical"
          return prop.endsWith("Width") ? (vertical ? TRACK_THICKNESS : TRACK_LENGTH) : vertical ? TRACK_LENGTH : TRACK_THICKNESS
        }
        return orig?.get ? orig.get.call(this) : 0
      },
    })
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
    for (const [prop, desc] of [
      ["clientWidth", origClientWidth],
      ["clientHeight", origClientHeight],
      ["offsetWidth", origOffsetWidth],
      ["offsetHeight", origOffsetHeight],
    ] as const) {
      if (desc) Object.defineProperty(HTMLElement.prototype, prop, desc)
      else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[prop]
    }
  }
}
