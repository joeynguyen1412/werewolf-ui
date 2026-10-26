// Edge refraction for material-refract (glass that bends the background at its edges).
//
// Only Chromium-based browsers draw an SVG displacement filter inside backdrop-filter. Other engines either ignore it
// or report support through @supports and then draw a see-through hole, so support is never read from @supports.
// This check runs in the browser and marks the root with data-material-refract; the material-refract utility adds
// the filter only under that attribute. Without it, material-refract looks exactly like material-thick.
// No framework dependency: call it once on the client (a Vite entry, a React effect, a plain script).

export const MATERIAL_REFRACT_ATTRIBUTE = "data-material-refract"

type BrandsNavigator = Navigator & { userAgentData?: { brands?: { brand: string }[] } }

/** True when the engine is Chromium (User-Agent Client Hints list a Chromium brand) and backdrop blur works. */
export function supportsMaterialRefraction(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined" || typeof CSS === "undefined") return false
  try {
    const brands = (navigator as BrandsNavigator).userAgentData?.brands ?? []
    const chromium = brands.some((b) => /chromium/i.test(b.brand))
    return chromium && CSS.supports("backdrop-filter", "blur(1px)")
  } catch {
    return false
  }
}

/**
 * Sets data-material-refract on `root` (default: the document element) when refraction is supported, and removes
 * it otherwise. Returns whether it is on. Safe to call more than once and on the server (it does nothing there).
 */
export function enableMaterialRefraction(root?: HTMLElement): boolean {
  if (typeof document === "undefined") return false
  const el = root ?? document.documentElement
  const on = supportsMaterialRefraction()
  if (on) el.setAttribute(MATERIAL_REFRACT_ATTRIBUTE, "")
  else el.removeAttribute(MATERIAL_REFRACT_ATTRIBUTE)
  return on
}

export type RefractMaterialOptions = {
  /** Width of the curved edge band that bends the backdrop, in px. Default: a third of the shorter side, at most 32. */
  bezel?: number
  /** How far the edge pulls the backdrop inward, in px at the very edge. Default: two bezel widths. */
  strength?: number
}

const SVG_NS = "http://www.w3.org/2000/svg"
let refractCount = 0

/** Corner radius in px from the element's computed style (the first value of the top-left corner). */
function cornerRadius(el: HTMLElement, w: number, h: number): number {
  const value = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0
  return Math.min(value, w / 2, h / 2)
}

/**
 * The displacement map for a rounded rectangle: red is the x offset, green the y offset, 128 is none. Inside the
 * bezel the offset points inward along the edge normal and grows toward the edge, like light bent by a curved lip
 * of glass; the flat middle stays still.
 */
function displacementMap(w: number, h: number, radius: number, bezel: number): string {
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d")
  if (!ctx) return ""
  const image = ctx.createImageData(w, h)
  const hx = w / 2, hy = h / 2
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - hx, py = y + 0.5 - hy
      // Signed distance to the rounded rectangle (negative inside) and its outward normal.
      const qx = Math.abs(px) - (hx - radius), qy = Math.abs(py) - (hy - radius)
      let dist: number, nx: number, ny: number
      if (qx > 0 && qy > 0) {
        const len = Math.hypot(qx, qy)
        dist = len - radius
        nx = (qx / len) * Math.sign(px)
        ny = (qy / len) * Math.sign(py)
      } else if (qx > qy) {
        dist = qx - radius
        nx = Math.sign(px)
        ny = 0
      } else {
        dist = qy - radius
        nx = 0
        ny = Math.sign(py)
      }
      const depth = -dist
      const t = depth < bezel ? 1 - Math.max(depth, 0) / bezel : 0
      const m = t * Math.sqrt(t)
      const i = (y * w + x) * 4
      image.data[i] = Math.round(128 - nx * m * 127)
      image.data[i + 1] = Math.round(128 - ny * m * 127)
      image.data[i + 2] = 128
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas.toDataURL()
}

/**
 * Edge refraction for one material-refract or material-clear element: builds an SVG displacement filter sized to
 * the element and sets it on --werewolf-refract-filter, which the utility adds to its backdrop filter under
 * data-material-refract (see enableMaterialRefraction). The map is rebuilt when the element's size or corner radius
 * changes. Returns a cleanup function. Does nothing where refraction is not supported or on the server.
 */
export function refractMaterial(el: HTMLElement, options: RefractMaterialOptions = {}): () => void {
  if (typeof document === "undefined" || !supportsMaterialRefraction()) return () => {}
  const id = `werewolf-refract-${++refractCount}`
  const svg = document.createElementNS(SVG_NS, "svg")
  svg.setAttribute("aria-hidden", "true")
  svg.setAttribute("width", "0")
  svg.setAttribute("height", "0")
  svg.style.position = "absolute"
  svg.style.pointerEvents = "none"
  const filter = document.createElementNS(SVG_NS, "filter")
  filter.id = id
  filter.setAttribute("filterUnits", "userSpaceOnUse")
  filter.setAttribute("primitiveUnits", "userSpaceOnUse")
  filter.setAttribute("color-interpolation-filters", "sRGB")
  const map = document.createElementNS(SVG_NS, "feImage")
  map.setAttribute("result", "map")
  map.setAttribute("preserveAspectRatio", "none")
  const displace = document.createElementNS(SVG_NS, "feDisplacementMap")
  displace.setAttribute("in", "SourceGraphic")
  displace.setAttribute("in2", "map")
  displace.setAttribute("xChannelSelector", "R")
  displace.setAttribute("yChannelSelector", "G")
  filter.append(map, displace)
  svg.append(filter)
  document.body.append(svg)

  let key = ""
  let frame = 0
  const build = () => {
    frame = 0
    const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight)
    if (!w || !h) return
    const radius = cornerRadius(el, w, h)
    const bezel = options.bezel ?? Math.min(32, Math.min(w, h) / 3)
    const strength = options.strength ?? bezel * 2
    const next = `${w}x${h}r${radius}b${bezel}s${strength}`
    if (next === key) return
    key = next
    for (const node of [filter, map]) {
      node.setAttribute("x", "0")
      node.setAttribute("y", "0")
      node.setAttribute("width", String(w))
      node.setAttribute("height", String(h))
    }
    map.setAttribute("href", displacementMap(w, h, radius, bezel))
    // feDisplacementMap moves by scale * (channel - 0.5), and the map stores up to half a channel, so twice the strength.
    displace.setAttribute("scale", String(strength * 2))
    el.style.setProperty("--werewolf-refract-filter", `url(#${id})`)
  }
  build()
  const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => {
    if (!frame) frame = requestAnimationFrame(build)
  })
  observer?.observe(el)
  return () => {
    observer?.disconnect()
    if (frame) cancelAnimationFrame(frame)
    el.style.removeProperty("--werewolf-refract-filter")
    svg.remove()
  }
}
