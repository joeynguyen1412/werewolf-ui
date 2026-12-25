/**
 * The chart drawing code is shared with React and written against `createElement(type, props, ...children)`. This is
 * that call for Angular: it builds a plain tree that ChartNodes draws. Function parts run at once with their props, a
 * fragment keeps its children together, and element props are spelled the way the DOM reads them (`class`,
 * `stroke-width`, `onpointermove`, a style string with `16px`).
 */

export type PointerEvent<T extends EventTarget = Element> = globalThis.PointerEvent & { currentTarget: T }

/** A style object as the drawing code writes it, in camelCase with numbers for pixels. */
export type CSSProperties = Record<string, string | number | undefined>

export const Fragment = Symbol("ChartFragment")

type Key = string | number

export type ChartElement = { type: string; props: Record<string, unknown>; children: ChartNode[]; key?: Key }
export type ChartFragment = { type: typeof Fragment; children: ChartNode[]; key?: Key }
export type ChartNode = ChartElement | ChartFragment | string | null | undefined | boolean | ChartNode[]

type Part = (props: Record<string, unknown>) => ChartNode
type Props = Record<string, unknown> | null | undefined

// SVG attributes that keep their capitals in markup; every other camelCase name is written with dashes.
const CAMEL_ATTRIBUTES = new Set([
  "viewBox", "preserveAspectRatio", "patternUnits", "patternContentUnits", "patternTransform", "gradientUnits",
  "gradientTransform", "clipPathUnits", "maskUnits", "maskContentUnits", "markerWidth", "markerHeight", "markerUnits",
  "refX", "refY", "textLength", "lengthAdjust", "spreadMethod", "startOffset", "stdDeviation", "pathLength",
])
const LOWER_ATTRIBUTES: Record<string, string> = { className: "class", htmlFor: "for", tabIndex: "tabindex", colSpan: "colspan", rowSpan: "rowspan" }
// Style properties that take a bare number; any other number is pixels.
const UNITLESS = new Set([
  "animationIterationCount", "aspectRatio", "columnCount", "columns", "flex", "flexGrow", "flexShrink", "fontWeight",
  "gridColumn", "gridRow", "lineClamp", "lineHeight", "opacity", "order", "orphans", "scale", "tabSize", "widows",
  "zIndex", "zoom", "fillOpacity", "floodOpacity", "stopOpacity", "strokeMiterlimit", "strokeOpacity", "strokeWidth",
])
const DASH = String.fromCharCode(45)
const dashed = (name: string) => name.replace(/[A-Z]/g, (letter) => DASH + letter.toLowerCase())

/** A style object as one declaration list, written the way React writes it: `rx:var(--radius-inner);font-size:12px`. */
export function styleText(style: unknown): string | undefined {
  if (typeof style === "string") return style || undefined
  if (!style || typeof style !== "object") return undefined
  const declarations = Object.entries(style as CSSProperties)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([name, value]) => {
      const property = name.startsWith(DASH + DASH) ? name : dashed(name)
      const text = typeof value === "number" && value !== 0 && !UNITLESS.has(name) && !name.startsWith(DASH + DASH) ? `${value}px` : String(value)
      return `${property}:${text}`
    })
  return declarations.length > 0 ? declarations.join(";") : undefined
}

function attributeName(name: string) {
  if (name in LOWER_ATTRIBUTES) return LOWER_ATTRIBUTES[name]
  if (/^on[A-Z]/.test(name)) {
    const capture = name.endsWith("Capture")
    const base = capture ? name.slice(0, -"Capture".length) : name
    const event = base === "onDoubleClick" ? "ondblclick" : base.toLowerCase()
    return capture ? `${event}capture` : event
  }
  if (name.startsWith("aria") || name.startsWith("data") || CAMEL_ATTRIBUTES.has(name)) return name
  return dashed(name)
}

function elementProps(props: Props) {
  const result: Record<string, unknown> = {}
  if (!props) return result
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined || name === "children" || name === "key") continue
    if (name === "style") {
      const text = styleText(value)
      if (text !== undefined) result["style"] = text
    } else result[attributeName(name)] = value
  }
  return result
}

// A list among the children keeps its own keys, as in React, so it becomes a fragment of its own.
function flatten(children: unknown[], out: ChartNode[] = []): ChartNode[] {
  for (const child of children) {
    if (Array.isArray(child)) out.push({ type: Fragment, children: flatten(child) })
    else if (child === null || child === undefined || typeof child === "boolean" || child === "") continue
    else if (typeof child === "number") out.push(String(child))
    else out.push(child as ChartNode)
  }
  return out
}

export function createElement<P extends object>(type: (props: P) => ChartNode, props: (Omit<P, "children"> & { key?: Key }) | null, ...children: unknown[]): ChartNode
export function createElement(type: string | typeof Fragment, props?: Props, ...children: unknown[]): ChartNode
export function createElement(type: string | Part | typeof Fragment, props?: Props, ...children: unknown[]): ChartNode {
  const key = props?.["key"] as Key | undefined
  if (type === Fragment) return { type: Fragment, children: flatten(children), key }
  if (typeof type === "function") {
    const own: Record<string, unknown> = { ...(props ?? {}) }
    delete own["key"]
    if (children.length > 0) own["children"] = children.length === 1 ? children[0] : children
    const node = type(own)
    if (key === undefined || node == null || typeof node === "boolean") return node
    if (typeof node === "object" && !Array.isArray(node)) return { ...node, key }
    return { type: Fragment, children: flatten([node]), key }
  }
  return { type, props: elementProps(props), children: flatten(children), key }
}

export type ChartEntry = { id: string; node: ChartElement | string }

/** The tree's elements and text in order, each with an id unique among its siblings, so a redraw keeps each one in place. */
export function chartEntries(nodes: ChartNode | ChartNode[], prefix = ""): ChartEntry[] {
  const out: ChartEntry[] = []
  const list = flatten(Array.isArray(nodes) ? nodes : [nodes])
  const seen = new Map<string, number>()
  list.forEach((node, index) => {
    if (typeof node === "string") out.push({ id: `${prefix}${index}t`, node })
    else if (node && typeof node === "object" && !Array.isArray(node)) {
      const own = `${prefix}${node.key !== undefined ? `k${String(node.key)}` : index}`
      // React draws a repeated key too, with a warning; the second one gets an id of its own here.
      const count = seen.get(own) ?? 0
      seen.set(own, count + 1)
      const id = count === 0 ? own : `${own}~${count}`
      if (node.type === Fragment) out.push(...chartEntries(node.children, `${id}/`))
      else out.push({ id, node: node as ChartElement })
    }
  })
  return out
}
