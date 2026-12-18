// Liquid glass optics for material-chrome, material-refract and material-clear:
//
// 1. Top/bottom luminous rim lighting (alongRimMap -> --werewolf-material-rim + data-material-rim): works in every
//    browser. Top and bottom edges catch white light (1.22px crisp lip + 7px soft exponential inner glow) fading smoothly
//    round corners to zero on upright sides; faint outside hairline & side shade live in CSS box-shadow.
// 2. Curved Snell-law bezel refraction with chromatic dispersion (--werewolf-refract-filter): Chromium-only. Only Chromium
//    draws an SVG filter inside backdrop-filter, gated by User-Agent Client Hints via data-material-refract on the root.
//
// Zero framework imports: runs in any React/Vite/plain script environment.

export const MATERIAL_REFRACT_ATTRIBUTE = "data-material-refract"
export const MATERIAL_RIM_ATTRIBUTE = "data-material-rim"
export const MATERIAL_GLASS_SELECTOR = ".material-chrome, .material-refract, .material-clear"

type BrandsNavigator = Navigator & { userAgentData?: { brands?: { brand: string }[] } }
type Rgba = readonly [number, number, number, number]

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
  /** Width of the curved bezel band that bends the backdrop, in px. Default: 30% of the shorter side, at most 36. */
  bezel?: number
  /** How far the bezel pulls the backdrop inward, in px at the very edge. Default: two bezel widths. */
  strength?: number
  /** Chromatic dispersion strength (0..1, default 0.6). 0 disables RGB splitting. */
  dispersion?: number
  /** Paint the lit glass rim on --werewolf-material-rim (default true). */
  rim?: boolean
  /** Rim lighting style: "along" (top-and-bottom glow, default) or "diagonal" (45deg/225deg). */
  rimStyle?: "along" | "diagonal"
}

const SVG_NS = "http://www.w3.org/2000/svg"
// Rim of a liquid glass control: a 1.22px crisp line and a 7px soft exponential inner glow along the top and bottom
// edges, fading out on the vertical sides.
const RIM_WIDTH = 1.22
const EDGE_WIDTH = 0.5
const GLOW = 0.31
const GLOW_FALL = 2.1
const GLOW_REACH = 7
const CACHE_LIMIT = 64
let refractCount = 0
let sharedDefs: SVGDefsElement | null = null
const rimCache = new Map<string, string>()
const displacementCache = new Map<string, { xUrl: string; yUrl: string }>()

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

// Snell's law refraction lookup through a convex squircle-lip glass bezel (IOR = 1.5).
// Entry 0 = outer rim (maximum bend, 1.0); entry 255 = inner edge where bezel meets flat glass (0.0).
const BEZEL_LUT = (() => {
  const table = new Float32Array(256)
  let peak = 0
  for (let i = 0; i < table.length; i++) {
    const t = Math.max(0.004, i / (table.length - 1))
    const lip = (1 - (1 - t) ** 4) ** 0.25
    const incident = Math.atan((1 - t) ** 3 / lip ** 3)
    const refracted = Math.asin(Math.sin(incident) / 1.5)
    table[i] = Math.tan(incident - refracted) * (0.6 + lip)
    if (table[i] > peak) peak = table[i]
  }
  for (let i = 0; i < table.length; i++) table[i] = peak > 0 ? table[i] / peak : 0
  table[table.length - 1] = 0
  return table
})()

function bezelCurve(t: number): number {
  const pos = clamp(t, 0, 1) * (BEZEL_LUT.length - 1)
  const lo = Math.floor(pos)
  const hi = Math.min(lo + 1, BEZEL_LUT.length - 1)
  return BEZEL_LUT[lo] + (BEZEL_LUT[hi] - BEZEL_LUT[lo]) * (pos - lo)
}

function getSharedDefs(): SVGDefsElement {
  if (sharedDefs?.isConnected) return sharedDefs
  const svg = document.createElementNS(SVG_NS, "svg")
  svg.setAttribute("aria-hidden", "true")
  svg.setAttribute("width", "0")
  svg.setAttribute("height", "0")
  svg.style.position = "absolute"
  svg.style.pointerEvents = "none"
  const defs = document.createElementNS(SVG_NS, "defs")
  svg.append(defs)
  document.body.append(svg)
  sharedDefs = defs
  return defs
}

function svgEl(tag: string, attrs: Record<string, string | number>): SVGElement {
  const node = document.createElementNS(SVG_NS, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v))
  return node
}

/** Corner radius in px from the element's computed style (top-left corner, clamped to half the shorter side). */
function cornerRadius(el: HTMLElement, w: number, h: number): number {
  const value = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0
  return Math.min(value, w / 2, h / 2)
}

/**
 * Superellipse exponent matching CSS `corner-shape` (round = 2, squircle = 4, superellipse(k) = 2^k).
 * Returns 2 when the engine does not support corner-shape so the painted rim always matches the actual CSS clip.
 */
function cornerShapeExponent(el: HTMLElement): number {
  if (typeof CSS === "undefined" || !CSS.supports("corner-shape", "squircle")) return 2
  const raw = getComputedStyle(el).getPropertyValue("corner-shape").trim().toLowerCase()
  if (!raw || raw === "round") return 2
  if (raw === "squircle") return 4
  const match = raw.match(/superellipse\(\s*([+-]?[\d.]+)\s*\)/)
  if (!match) return 2
  const k = parseFloat(match[1])
  if (!Number.isFinite(k) || k <= 0) return 2
  return clamp(2 ** k, 1.05, 16)
}

function projectSuperellipse(u: number, v: number, e: number): [number, number] {
  const m = Math.max(u, v)
  if (m <= 0) return [1, 0]
  const scale = m * ((u / m) ** e + (v / m) ** e) ** (1 / e)
  return [u / scale, v / scale]
}

function superellipseNormal(u: number, v: number, e: number): [number, number] {
  const m = Math.max(u, v)
  if (m <= 0) return [1, 0]
  const gx = (u / m) ** (e - 1)
  const gy = (v / m) ** (e - 1)
  const len = Math.hypot(gx, gy) || 1
  return [gx / len, gy / len]
}

/** Signed distance (negative inside) and unit outward normal for a centered rounded or superellipse rectangle. */
function roundedRectEdge(
  px: number,
  py: number,
  hx: number,
  hy: number,
  radius: number,
  exponent: number,
  out: { dist: number; nx: number; ny: number },
) {
  const qx = Math.abs(px) - (hx - radius)
  const qy = Math.abs(py) - (hy - radius)
  if (qx > 0 && qy > 0) {
    if (Math.abs(exponent - 2) < 0.01 || radius <= 0) {
      const len = Math.hypot(qx, qy)
      out.dist = len - radius
      out.nx = (qx / len) * Math.sign(px)
      out.ny = (qy / len) * Math.sign(py)
      return
    }
    const ax = qx / radius
    const ay = qy / radius
    let [nu, nv] = projectSuperellipse(ax, ay, exponent)
    for (let step = 0; step < 6; step++) {
      const [fnx, fny] = superellipseNormal(nu, nv, exponent)
      const tx = -fny
      const ty = fnx
      const along = (ax - nu) * tx + (ay - nv) * ty
      ;[nu, nv] = projectSuperellipse(Math.max(1e-6, nu + tx * along), Math.max(1e-6, nv + ty * along), exponent)
    }
    const [fnx, fny] = superellipseNormal(nu, nv, exponent)
    const dot = (ax - nu) * fnx + (ay - nv) * fny
    out.dist = (dot < 0 ? -1 : 1) * Math.hypot(ax - nu, ay - nv) * radius
    out.nx = fnx * Math.sign(px)
    out.ny = fny * Math.sign(py)
  } else if (qx > qy) {
    out.dist = qx - radius
    out.nx = Math.sign(px)
    out.ny = 0
  } else {
    out.dist = qy - radius
    out.nx = 0
    out.ny = Math.sign(py)
  }
}

function parseCssColor(raw: string, fallback: Rgba): Rgba {
  const s = raw.trim().toLowerCase()
  if (!s) return fallback
  if (s === "transparent" || s === "none") return [0, 0, 0, 0]
  if (s.startsWith("#")) {
    const hex = s.slice(1)
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0] + hex[0], 16)
      const g = parseInt(hex[1] + hex[1], 16)
      const b = parseInt(hex[2] + hex[2], 16)
      const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1
      return [r, g, b, a]
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16)
      const g = parseInt(hex.slice(2, 4), 16)
      const b = parseInt(hex.slice(4, 6), 16)
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1
      return [r, g, b, a]
    }
  }
  const nums = s.match(/[\d.]+%?/g)
  if (nums && nums.length >= 3) {
    const toByte = (v: string) => (v.endsWith("%") ? Math.round((parseFloat(v) / 100) * 255) : Math.round(parseFloat(v)))
    const toAlpha = (v?: string) => (!v ? 1 : v.endsWith("%") ? parseFloat(v) / 100 : parseFloat(v))
    return [toByte(nums[0]), toByte(nums[1]), toByte(nums[2]), clamp(toAlpha(nums[3]), 0, 1)]
  }
  return fallback
}

const DEFAULT_EDGE_COLOR: Rgba = [255, 255, 255, 0.09]
const DEFAULT_HIGHLIGHT_COLOR: Rgba = [255, 255, 255, 0.22]

/**
 * Generates separate opaque grayscale X and Y displacement maps. Grayscale PNGs (R=G=B, A=255) pass through wide-gamut
 * Display P3 conversion without cross-coupling X and Y axes and avoid premultiplied-alpha attenuation.
 */
function displacementAxisMaps(w: number, h: number, radius: number, exponent: number, bezel: number): { xUrl: string; yUrl: string } | null {
  const key = `${w}x${h}|${radius}|${exponent.toFixed(2)}|${bezel}`
  const cached = displacementCache.get(key)
  if (cached) return cached
  const maps = drawDisplacementAxisMaps(w, h, radius, exponent, bezel)
  if (!maps) return null
  if (displacementCache.size >= CACHE_LIMIT) displacementCache.delete(displacementCache.keys().next().value!)
  displacementCache.set(key, maps)
  return maps
}

function drawDisplacementAxisMaps(w: number, h: number, radius: number, exponent: number, bezel: number): { xUrl: string; yUrl: string } | null {
  const cX = document.createElement("canvas")
  const cY = document.createElement("canvas")
  cX.width = cY.width = w
  cX.height = cY.height = h
  const ctxX = cX.getContext("2d")
  const ctxY = cY.getContext("2d")
  if (!ctxX || !ctxY) return null
  const imgX = ctxX.createImageData(w, h)
  const imgY = ctxY.createImageData(w, h)
  const hx = w / 2
  const hy = h / 2
  const round = clamp(Math.max(radius, bezel), 0, Math.min(hx, hy))
  const edge = { dist: 0, nx: 0, ny: 0 }
  const dir = { dist: 0, nx: 0, ny: 0 }

  for (let y = 0; y < h; y++) {
    const py = y + 0.5 - hy
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - hx
      roundedRectEdge(px, py, hx, hy, radius, exponent, edge)
      const depth = -edge.dist
      const i = (y * w + x) * 4
      if (depth >= bezel || depth < 0) {
        imgX.data[i] = imgX.data[i + 1] = imgX.data[i + 2] = 128
        imgX.data[i + 3] = 255
        imgY.data[i] = imgY.data[i + 1] = imgY.data[i + 2] = 128
        imgY.data[i + 3] = 255
        continue
      }
      // Smooth corner normal from a corner at least as round as the bezel, preventing corner pinch creases.
      if (round > radius) roundedRectEdge(px, py, hx, hy, round, exponent, dir)
      else {
        dir.nx = edge.nx
        dir.ny = edge.ny
      }
      const m = bezelCurve(depth / bezel) * clamp(depth, 0, 1)
      const vx = Math.round(128 - dir.nx * m * 127)
      const vy = Math.round(128 - dir.ny * m * 127)
      imgX.data[i] = imgX.data[i + 1] = imgX.data[i + 2] = vx
      imgX.data[i + 3] = 255
      imgY.data[i] = imgY.data[i + 1] = imgY.data[i + 2] = vy
      imgY.data[i + 3] = 255
    }
  }
  ctxX.putImageData(imgX, 0, 0)
  ctxY.putImageData(imgY, 0, 0)
  return { xUrl: cX.toDataURL(), yUrl: cY.toDataURL() }
}

/**
 * Generates the lit glass rim map:
 * - "along" (default): pure white 1.22px top/bottom lip + 7px exponential inner glow,
 *   fading out around corners to zero on upright vertical sides (no edge line inside; outside hairline sits in CSS).
 * - "diagonal": 45deg/225deg directional specular catchlight over a 0.5px edge hairline.
 */
function specularRimMap(
  w: number,
  h: number,
  radius: number,
  exponent: number,
  highlight: Rgba,
  edgeColor: Rgba,
  dpr: number,
  rimStyle: "along" | "diagonal" = "along",
): string {
  const key = `${rimStyle}|${w}x${h}|${radius}|${exponent.toFixed(2)}|${highlight.join(",")}|${rimStyle === "along" ? "" : edgeColor.join(",")}|${dpr}`
  const cached = rimCache.get(key)
  if (cached) return cached

  const cols = Math.max(1, Math.round(w * dpr))
  const rows = Math.max(1, Math.round(h * dpr))
  const canvas = document.createElement("canvas")
  canvas.width = cols
  canvas.height = rows
  const ctx = canvas.getContext("2d")
  if (!ctx) return ""
  const image = ctx.createImageData(cols, rows)
  const data = image.data
  const hx = w / 2
  const hy = h / 2
  const corner = clamp(radius, 0, Math.min(hx, hy))
  const half = 0.5 / dpr
  const shine = highlight[3]
  const at = { dist: 0, nx: 0, ny: 0 }

  if (rimStyle === "along") {
    const band = GLOW_REACH + 2 / dpr
    for (let row = 0; row < rows; row++) {
      const py = ((row + 0.5) / rows) * h - hy
      if (hy - Math.abs(py) > band) continue
      for (let col = 0; col < cols; col++) {
        const px = ((col + 0.5) / cols) * w - hx
        roundedRectEdge(px, py, hx, hy, corner, exponent, at)
        const depth = -at.dist
        if (depth < -half || depth > GLOW_REACH) continue
        const facing = Math.abs(at.ny)
        if (facing <= 0) continue
        const inside = Math.max(0, depth)
        const along = inside / RIM_WIDTH
        const line = along < 1 ? 1 - along ** 1.5 : 0
        const glow = GLOW * Math.exp(-inside / GLOW_FALL) * (1 - inside / GLOW_REACH)
        const cover = clamp((depth + half) * dpr, 0, 1)
        const alpha = shine * facing ** 3 * Math.max(line, glow) * cover
        if (alpha <= 0) continue
        const i = (row * cols + col) * 4
        data[i] = highlight[0]
        data[i + 1] = highlight[1]
        data[i + 2] = highlight[2]
        data[i + 3] = Math.round(255 * alpha)
      }
    }
  } else {
    const band = 2 * RIM_WIDTH + 2 / dpr
    for (let row = 0; row < rows; row++) {
      const py = ((row + 0.5) / rows) * h - hy
      const down = hy - Math.abs(py)
      const inner = down > band ? hx - Math.max(band, down < corner ? corner : 0) : 0
      const skipFrom = inner > 0 ? Math.ceil(((hx - inner) / w) * cols) : cols
      const skipTo = cols - skipFrom
      for (let col = 0; col < cols; col++) {
        if (col === skipFrom && skipTo > skipFrom) col = skipTo
        const px = ((col + 0.5) / cols) * w - hx
        roundedRectEdge(px, py, hx, hy, corner, exponent, at)
        const depth = -at.dist
        if (depth < -half || depth > 2 * RIM_WIDTH) continue
        const facing = Math.abs(at.nx + at.ny)
        const reach = RIM_WIDTH * Math.sqrt(Math.max(1, facing))
        const along = Math.max(0, depth) / reach
        const cover = clamp((depth + half) * dpr, 0, 1)
        const lined = clamp((Math.min(EDGE_WIDTH, depth + half) - Math.max(0, depth - half)) * dpr, 0, 1)
        const light = along < 1 ? shine * Math.min(1, facing) ** 1.5 * (1 - along ** 1.5) * cover : 0
        const line = edgeColor[3] * lined * (1 - light)
        const alpha = light + line
        if (alpha <= 0) continue
        const i = (row * cols + col) * 4
        data[i] = Math.round((highlight[0] * light + edgeColor[0] * line) / alpha)
        data[i + 1] = Math.round((highlight[1] * light + edgeColor[1] * line) / alpha)
        data[i + 2] = Math.round((highlight[2] * light + edgeColor[2] * line) / alpha)
        data[i + 3] = Math.round(255 * alpha)
      }
    }
  }
  ctx.putImageData(image, 0, 0)
  const url = canvas.toDataURL()
  if (rimCache.size >= CACHE_LIMIT) rimCache.delete(rimCache.keys().next().value!)
  rimCache.set(key, url)
  return url
}

// Shared theme-change registry so glass rims repaint immediately when data-theme or prefers-color-scheme switches.
const themeListeners = new Set<() => void>()
let stopThemeWatch: (() => void) | null = null

function subscribeThemeChange(fn: () => void): () => void {
  themeListeners.add(fn)
  if (!stopThemeWatch && typeof document !== "undefined") {
    const notify = () => themeListeners.forEach((cb) => cb())
    const mo = typeof MutationObserver === "undefined" ? null : new MutationObserver(notify)
    mo?.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"], subtree: true })
    const mq = typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null
    mq?.addEventListener?.("change", notify)
    stopThemeWatch = () => {
      mo?.disconnect()
      mq?.removeEventListener?.("change", notify)
    }
  }
  return () => {
    themeListeners.delete(fn)
    if (!themeListeners.size && stopThemeWatch) {
      stopThemeWatch()
      stopThemeWatch = null
    }
  }
}

function populateRefractionFilter(filter: SVGElement, w: number, h: number, xUrl: string, yUrl: string, scale: number, dispersion: number) {
  filter.setAttribute("x", "0")
  filter.setAttribute("y", "0")
  filter.setAttribute("width", String(w))
  filter.setAttribute("height", String(h))
  filter.replaceChildren()

  // Combine the two wide-gamut-safe grayscale axis maps into one (R=x, G=y, A=1) displacement field.
  filter.append(
    svgEl("feImage", { x: 0, y: 0, width: w, height: h, href: xUrl, preserveAspectRatio: "none", result: "mx" }),
    svgEl("feColorMatrix", { in: "mx", type: "matrix", values: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0", result: "mxR" }),
    svgEl("feImage", { x: 0, y: 0, width: w, height: h, href: yUrl, preserveAspectRatio: "none", result: "my" }),
    svgEl("feColorMatrix", { in: "my", type: "matrix", values: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0", result: "myG" }),
    svgEl("feComposite", { in: "mxR", in2: "myG", operator: "arithmetic", k1: 0, k2: 1, k3: 1, k4: 0, result: "map" }),
  )

  const split = clamp(dispersion, 0, 1) * 0.14
  if (split > 0.001) {
    filter.append(
      svgEl("feDisplacementMap", { in: "SourceGraphic", in2: "map", xChannelSelector: "R", yChannelSelector: "G", scale: (scale * (1 + split)).toFixed(2), result: "r0" }),
      svgEl("feColorMatrix", { in: "r0", type: "matrix", values: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0", result: "r" }),
      svgEl("feDisplacementMap", { in: "SourceGraphic", in2: "map", xChannelSelector: "R", yChannelSelector: "G", scale: scale.toFixed(2), result: "g0" }),
      svgEl("feColorMatrix", { in: "g0", type: "matrix", values: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0", result: "g" }),
      svgEl("feDisplacementMap", { in: "SourceGraphic", in2: "map", xChannelSelector: "R", yChannelSelector: "G", scale: (scale * (1 - split)).toFixed(2), result: "b0" }),
      svgEl("feColorMatrix", { in: "b0", type: "matrix", values: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0", result: "b" }),
      svgEl("feBlend", { in: "r", in2: "g", mode: "screen", result: "rg" }),
      svgEl("feBlend", { in: "rg", in2: "b", mode: "screen" }),
    )
  } else {
    filter.append(
      svgEl("feDisplacementMap", { in: "SourceGraphic", in2: "map", xChannelSelector: "R", yChannelSelector: "G", scale: String(scale) }),
    )
  }
}

/**
 * Liquid glass optics for one material-chrome, material-refract or material-clear element:
 * - Paints the lit glass rim (--werewolf-material-rim + data-material-rim) in all browsers.
 * - In Chromium, also builds a curved-bezel SVG refraction filter with chromatic dispersion on --werewolf-refract-filter.
 * Rebuilds automatically on resize and theme changes. Returns a cleanup function.
 */
export function refractMaterial(el: HTMLElement, options: RefractMaterialOptions = {}): () => void {
  if (typeof document === "undefined") return () => {}
  // One element gets one filter and one observer, however many callers mount it (a component and
  // observeMaterialRefraction on the same page): the first caller's options win, and the optics stay until the last
  // caller's cleanup.
  const shared = mountedMaterials.get(el)
  if (shared) {
    shared.users += 1
    return releaseOnce(el, shared)
  }
  const entry = { users: 1, stop: mountMaterial(el, options) }
  mountedMaterials.set(el, entry)
  return releaseOnce(el, entry)
}

const mountedMaterials = new WeakMap<HTMLElement, { users: number; stop: () => void }>()

function releaseOnce(el: HTMLElement, entry: { users: number; stop: () => void }): () => void {
  let released = false
  return () => {
    if (released) return
    released = true
    entry.users -= 1
    if (entry.users > 0) return
    entry.stop()
    if (mountedMaterials.get(el) === entry) mountedMaterials.delete(el)
  }
}

function mountMaterial(el: HTMLElement, options: RefractMaterialOptions): () => void {
  const canRefract = supportsMaterialRefraction()
  const paintRim = options.rim !== false
  if (!canRefract && !paintRim) return () => {}

  const dispersion = options.dispersion ?? 0.6
  const rimStyle = options.rimStyle ?? "along"
  let filter: SVGElement | null = null
  let id = ""
  if (canRefract) {
    id = `werewolf-refract-${++refractCount}`
    filter = svgEl("filter", {
      id,
      filterUnits: "userSpaceOnUse",
      primitiveUnits: "userSpaceOnUse",
      "color-interpolation-filters": "sRGB",
    })
    getSharedDefs().append(filter)
  }

  let refractKey = ""
  let rimKey = ""
  let frame = 0

  const build = () => {
    frame = 0
    const w = Math.round(el.offsetWidth)
    const h = Math.round(el.offsetHeight)
    if (!w || !h) return
    const radius = cornerRadius(el, w, h)
    const exponent = cornerShapeExponent(el)

    if (paintRim) {
      const style = getComputedStyle(el)
      const edgeRaw = style.getPropertyValue("--color-border-material-edge")
      const hiRaw = style.getPropertyValue("--color-overlay-highlight-on-material")
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const nextRim = `${rimStyle}|${w}x${h}r${radius}e${exponent.toFixed(2)}|${edgeRaw}|${hiRaw}|${dpr}`
      if (nextRim !== rimKey) {
        rimKey = nextRim
        const edgeColor = parseCssColor(edgeRaw, DEFAULT_EDGE_COLOR)
        const hiColor = parseCssColor(hiRaw, DEFAULT_HIGHLIGHT_COLOR)
        const url = specularRimMap(w, h, radius, exponent, hiColor, edgeColor, dpr, rimStyle)
        if (url) {
          el.style.setProperty("--werewolf-material-rim", `url("${url}")`)
          el.setAttribute(MATERIAL_RIM_ATTRIBUTE, "")
        }
      }
    }

    if (canRefract && filter) {
      const bezel = options.bezel ?? Math.min(36, Math.round(Math.min(w, h) * 0.3))
      const strength = options.strength ?? bezel * 2
      const next = `${w}x${h}r${radius}e${exponent.toFixed(2)}b${bezel}s${strength}d${dispersion}`
      if (next !== refractKey) {
        refractKey = next
        const maps = displacementAxisMaps(w, h, radius, exponent, Math.max(1, bezel))
        if (maps) {
          populateRefractionFilter(filter, w, h, maps.xUrl, maps.yUrl, strength * 2, dispersion)
          el.style.setProperty("--werewolf-refract-filter", `url(#${id})`)
        }
      }
    }
  }

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(build)
  }

  build()
  const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(schedule)
  observer?.observe(el)
  const unwatchTheme = paintRim ? subscribeThemeChange(schedule) : () => {}

  return () => {
    observer?.disconnect()
    unwatchTheme()
    if (frame) cancelAnimationFrame(frame)
    el.style.removeProperty("--werewolf-refract-filter")
    el.style.removeProperty("--werewolf-material-rim")
    el.removeAttribute(MATERIAL_RIM_ATTRIBUTE)
    filter?.remove()
  }
}

/**
 * Automatically enables refraction on the document root and mounts refractMaterial on every .material-chrome,
 * .material-refract and .material-clear element inside `root` (default: document.body), including Server-rendered
 * components such as Button variant="glass". Returns a cleanup function.
 */
export function observeMaterialRefraction(root?: HTMLElement, options?: RefractMaterialOptions): () => void {
  if (typeof document === "undefined") return () => {}
  enableMaterialRefraction()
  const container = root ?? document.body
  if (!container) return () => {}

  const mounted = new Map<HTMLElement, () => void>()
  const attach = (node: Element) => {
    if (!(node instanceof HTMLElement)) return
    if (node.matches(MATERIAL_GLASS_SELECTOR) && !mounted.has(node)) {
      mounted.set(node, refractMaterial(node, options))
    }
    node.querySelectorAll<HTMLElement>(MATERIAL_GLASS_SELECTOR).forEach((el) => {
      if (!mounted.has(el)) mounted.set(el, refractMaterial(el, options))
    })
  }
  const detach = (node: Element) => {
    if (!(node instanceof HTMLElement)) return
    const stop = mounted.get(node)
    if (stop) {
      stop()
      mounted.delete(node)
    }
    node.querySelectorAll<HTMLElement>(MATERIAL_GLASS_SELECTOR).forEach((el) => {
      const childStop = mounted.get(el)
      if (childStop) {
        childStop()
        mounted.delete(el)
      }
    })
  }

  attach(container)
  const observer = typeof MutationObserver === "undefined" ? null : new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "attributes" && record.target instanceof HTMLElement) {
        const el = record.target
        if (el.matches(MATERIAL_GLASS_SELECTOR)) {
          if (!mounted.has(el)) mounted.set(el, refractMaterial(el, options))
        } else if (mounted.has(el)) {
          mounted.get(el)!()
          mounted.delete(el)
        }
      }
      record.addedNodes.forEach((n) => {
        if (n instanceof Element) attach(n)
      })
      record.removedNodes.forEach((n) => {
        if (n instanceof Element) detach(n)
      })
    }
  })
  observer?.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] })

  return () => {
    observer?.disconnect()
    mounted.forEach((stop) => stop())
    mounted.clear()
  }
}
