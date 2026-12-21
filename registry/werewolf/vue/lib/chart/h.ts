import { Fragment as VueFragment, cloneVNode, h as vueH, isVNode, type VNodeChild } from "vue"

/**
 * The chart drawing code is shared with React and written against `createElement(type, props, ...children)`. This is
 * that call for Vue: function parts run at once with their props, a fragment returns its children, and element props
 * are spelled the way the DOM reads them (`class`, `stroke-width`, `onPointermove`, `16px`).
 */

export type PointerEvent<T extends EventTarget = Element> = globalThis.PointerEvent & { currentTarget: T }

export const Fragment = Symbol("ChartFragment")

type Part = (props: Record<string, unknown>) => VNodeChild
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

function styleOf(style: unknown) {
  if (!style || typeof style !== "object") return style
  return Object.fromEntries(
    Object.entries(style as Record<string, unknown>)
      .filter(([, value]) => value !== undefined && value !== null && value !== "")
      .map(([name, value]) => [name, typeof value === "number" && value !== 0 && !UNITLESS.has(name) && !name.startsWith(DASH + DASH) ? `${value}px` : value]),
  )
}

function attributeName(name: string) {
  if (name in LOWER_ATTRIBUTES) return LOWER_ATTRIBUTES[name]
  if (/^on[A-Z]/.test(name)) {
    const modifier = /(Capture|Once|Passive)$/.exec(name)?.[1] ?? ""
    const base = modifier ? name.slice(0, -modifier.length) : name
    const event = base === "onDoubleClick" ? "onDblclick" : `on${base[2]}${base.slice(3).toLowerCase()}`
    return event + modifier
  }
  if (name.startsWith("aria") || name.startsWith("data") || CAMEL_ATTRIBUTES.has(name)) return name
  return dashed(name)
}

function elementProps(props: Props) {
  if (!props) return null
  const result: Record<string, unknown> = {}
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined || name === "children") continue
    if (name === "key") result.key = value
    else if (name === "style") result.style = styleOf(value)
    else result[attributeName(name)] = value
  }
  return result
}

function flatten(children: unknown[], out: VNodeChild[] = []): VNodeChild[] {
  for (const child of children) {
    if (Array.isArray(child)) flatten(child, out)
    else if (child === null || child === undefined || typeof child === "boolean" || child === "") continue
    else if (typeof child === "number") out.push(String(child))
    else out.push(child as VNodeChild)
  }
  return out
}

type Key = string | number | symbol

export function createElement<P extends object>(type: (props: P) => VNodeChild, props: (Omit<P, "children"> & { key?: Key }) | null, ...children: unknown[]): VNodeChild
export function createElement(type: string | typeof Fragment, props?: Props, ...children: unknown[]): VNodeChild
export function createElement(type: string | Part | typeof Fragment, props?: Props, ...children: unknown[]): VNodeChild {
  const kids = flatten(children)
  const key = props?.key as Key | undefined
  if (type === Fragment) return vueH(VueFragment, key !== undefined ? { key } : null, kids)
  if (typeof type === "function") {
    const own: Record<string, unknown> = { ...(props ?? {}) }
    delete own.key
    if (children.length > 0) own.children = children.length === 1 ? children[0] : children
    const node = type(own)
    if (key === undefined || node == null || typeof node === "boolean") return node
    if (isVNode(node)) return cloneVNode(node, { key })
    return Array.isArray(node) ? vueH(VueFragment, { key }, node) : node
  }
  return vueH(type, elementProps(props), kids)
}
