import type { AttrValue, JsxCall, JsxElement, JsxNode, JsxObject } from "@/lib/jsx-lite"
import angularParts from "@/registry/werewolf/angular/parts.json"

type Part = { folder: string; selector: string }
/** Every part an Angular component ships, by name, with the file it is imported from and its selector. */
const ANGULAR_PARTS = new Map<string, Part>(
  Object.entries(angularParts as Record<string, Record<string, string>>).flatMap(([folder, parts]) => Object.entries(parts).map(([name, selector]) => [name, { folder, selector }] as const)),
)

/**
 * The tag a part goes on when its selector leaves it open, where that is not a <div>: the tag React draws, or an
 * <ng-container> for a part that draws nothing.
 */
const TAGS: Record<string, string> = {
  CardTitle: "h3",
  CardDescription: "p",
  KbdGroup: "span",
  InputGroupAddon: "span",
  TooltipGroup: "ng-container",
}

const INTRINSIC = new Set(["a", "span", "div", "p", "h1", "h2", "h3", "label", "strong", "em", "code", "img", "video", "source", "ul", "li", "form", "button", "svg"])
const VOID = new Set(["img", "source", "input", "br", "hr"])
/** React attribute names that an Angular template writes as HTML does. */
const RENAMED: Record<string, string> = {
  className: "class",
  htmlFor: "for",
  autoFocus: "autofocus",
  autoComplete: "autocomplete",
  tabIndex: "tabindex",
  maxLength: "maxlength",
  minLength: "minlength",
  inputMode: "inputmode",
  enterKeyHint: "enterkeyhint",
  spellCheck: "spellcheck",
  colSpan: "colspan",
  rowSpan: "rowspan",
  srcSet: "srcset",
  crossOrigin: "crossorigin",
}

const quoteAttr = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;")
const quoteText = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/[{}]/g, (brace) => (brace === "{" ? "&lbrace;" : "&rbrace;")).replace(/@/g, "&commat;")
const isElement = (value: AttrValue): value is JsxElement => typeof value === "object" && !Array.isArray(value) && "type" in value && value.type === "element"
const literal = (item: string | number | boolean) => (typeof item === "string" ? `'${item.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'` : String(item))
const isRef = (value: AttrValue): value is { ref: string } => typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 1 && typeof (value as { ref?: unknown }).ref === "string"
const isCall = (value: AttrValue): value is JsxCall => typeof value === "object" && !Array.isArray(value) && "call" in value && "args" in value
const objectLiteral = (value: JsxObject) => `{ ${Object.entries(value).map(([field, item]) => `${field}: ${literal(item)}`).join(", ")} }`

/** Thrown inside the printer when the tree uses a part that has no Angular version yet. */
export class NotPrintable extends Error {}

/** The props that Angular components take with a two-way binding, so value with its setter is [(value)]. */
const MODELS = new Set(["value", "open", "checked", "pressed", "selectionMode", "page", "expanded", "index", "selected", "collapsed", "search", "hiddenSeries", "country", "wrap"])
const DOM_EVENTS = new Set(["onClick", "onDoubleClick", "onKeyDown", "onKeyUp", "onFocus", "onBlur", "onMouseEnter", "onMouseLeave", "onPointerDown", "onPointerUp", "onInput"])

/** What printing collects: the parts, icons and helpers to import, and which names are state (signals). */
export type AngularContext = { names: Set<string>; state: Set<string> }

const lower = (name: string) => name[0].toLowerCase() + name.slice(1)

/** A React default<Prop> is the prop itself in Angular: a value with no two-way binding is where the control starts. */
const inputName = (key: string) => (/^default[A-Z]/.test(key) ? lower(key.slice("default".length)) : (RENAMED[key] ?? key))

function attribute(element: string, key: string, value: AttrValue, ctx: AngularContext, prefix = ""): string {
  if (/^on[A-Z]/.test(key) && (isRef(value) || isCall(value))) {
    const event = DOM_EVENTS.has(key) ? key.slice(2).toLowerCase() : lower(key.slice(2))
    return `(${event})="${quoteAttr(isRef(value) ? `${value.ref}($event)` : `${value.call}(${objectLiteral(value.args)})`)}"`
  }
  const own = inputName(key)
  const name = prefix && !/^(?:aria|data)-/.test(own) ? prefix + own[0].toUpperCase() + own.slice(1) : own
  // Mixed is an input of its own, so checked stays on or off.
  if (value === "indeterminate" && own === "checked") return "[indeterminate]=\"true\""
  if (typeof value === "string") return `${name}="${quoteAttr(value)}"`
  if (value === true && /^aria-/.test(name)) return `${name}="true"`
  if (value === true && !MODELS.has(own)) return name
  const bound = (expression: string) => `[${/^(?:aria|data)-/.test(name) && INTRINSIC.has(element) ? `attr.${name}` : name}]="${quoteAttr(expression)}"`
  if (typeof value === "number" || typeof value === "boolean") return bound(String(value))
  if (Array.isArray(value)) return bound(`[${value.map(literal).join(", ")}]`)
  if (isRef(value)) return bound(ctx.state.has(value.ref) ? `${value.ref}()` : value.ref)
  return bound(objectLiteral(value as JsxObject))
}

const setterOf = (state: string) => `set${state[0].toUpperCase()}${state.slice(1)}`

/** The attributes of one element. A state prop with its setter (open and onOpenChange) is one two-way binding. */
function attributes(element: string, entries: [string, AttrValue][], ctx: AngularContext, prefix = ""): string[] {
  const models = new Map<string, string>()
  for (const [key, value] of entries) {
    if (!isRef(value) || !MODELS.has(key)) continue
    const setter = entries.find(([other]) => other === `on${key[0].toUpperCase()}${key.slice(1)}Change`)?.[1]
    if (setter && isRef(setter) && setter.ref === setterOf(value.ref)) models.set(key, value.ref)
  }
  return entries.flatMap(([key, value]) => {
    const name = prefix ? prefix + key[0].toUpperCase() + key.slice(1) : key
    if (models.has(key)) return [`[(${name})]="${models.get(key)}"`]
    const state = /^on([A-Z]\w*)Change$/.exec(key)
    if (state && models.has(lower(state[1]))) return []
    return [attribute(element, key, value, ctx, prefix)]
  })
}

/** Where a part's own attribute goes: on its own tag (`ww-switch`), or as an attribute on another (`<button wwButton>`). */
function opening(name: string): { tag: string; marker: string[] } {
  const { selector } = ANGULAR_PARTS.get(name)!
  const [first] = selector.split(", ")
  const marker = /\[(\w+)\]/.exec(first)?.[1]
  if (!marker) return { tag: first, marker: [] }
  return { tag: TAGS[name] ?? (/^[\w-]+(?=\[)/.exec(first)?.[0] || "div"), marker: [marker] }
}

function printNode(node: JsxNode, depth: number, ctx: AngularContext, inline: boolean, extra: string[] = []): string {
  const pad = inline ? "" : "  ".repeat(depth)
  if (node.type === "text") return pad + quoteText(node.value)
  if (/^Icon[A-Z]/.test(node.name)) {
    ctx.names.add(node.name)
    ctx.names.add("Icon")
    return `${pad}<${["svg", ...extra, `[wwIcon]="${node.name}"`, ...attributes("svg", Object.entries(node.props), ctx)].join(" ").replace(/\[size\]="(\d+)"/, 'size="$1"')}></svg>`
  }
  const own = INTRINSIC.has(node.name)
  if (!own) {
    if (!ANGULAR_PARTS.has(node.name)) throw new NotPrintable(node.name)
    ctx.names.add(node.name)
  }
  const child = node.children.length === 1 && node.children[0].type === "element" ? node.children[0] : undefined
  // A tooltip is attributes on the element it describes.
  if (node.name === "Tooltip" && child) {
    const { content, ...props } = node.props
    const hint = typeof content === "string" ? `wwTooltip="${quoteAttr(content)}"` : attribute(node.name, "wwTooltip", content, ctx)
    return printNode(child, depth, ctx, inline, [...extra, hint, ...attributes(node.name, Object.entries(props), ctx, "tooltip")])
  }
  const { tag, marker } = own ? { tag: node.name, marker: [] } : opening(node.name)
  const entries = Object.entries(node.props).filter(([key]) => key !== "asChild")
  const plain = attributes(node.name, entries.filter(([, value]) => !isElement(value)), ctx)
  // asChild: both parts go on the one element, which Angular draws once.
  if (node.props.asChild === true && child) return printNode(child, depth, ctx, inline, [...extra, ...marker, ...plain])
  // A React prop that takes a node is a template of the same name.
  const slots = entries.filter(([, value]) => isElement(value)) as [string, JsxElement][]
  const open = [tag, ...marker, ...extra, ...plain].join(" ")
  if (!slots.length && !node.children.length) return tag.startsWith("ww-") || VOID.has(tag) ? `${pad}<${open} />` : `${pad}<${open}></${tag}>`
  // Text beside other content goes on one line: JSX drops the line breaks around it, a template would keep a space.
  const textual = node.children.some((item) => item.type === "text")
  if (inline || (textual && (slots.length > 0 || node.children.length > 1))) {
    const inner = [
      ...slots.map(([key, value]) => `<ng-template #${key}>${printNode(value, 0, ctx, true)}</ng-template>`),
      ...node.children.map((item) => printNode(item, 0, ctx, true)),
    ]
    return `${pad}<${open}>${inner.join("")}</${tag}>`
  }
  if (!slots.length && textual) return `${pad}<${open}>${quoteText((node.children[0] as { value: string }).value)}</${tag}>`
  const inner = [
    ...slots.map(([key, value]) => `${pad}  <ng-template #${key}>\n${printNode(value, depth + 2, ctx, false)}\n${pad}  </ng-template>`),
    ...node.children.map((item) => printNode(item, depth + 1, ctx, false)),
  ]
  return `${pad}<${open}>\n${inner.join("\n")}\n${pad}</${tag}>`
}

/** The tree as an Angular template. `ctx.names` collects what the component around it imports. */
export function angularTemplate(tree: JsxNode[], ctx: AngularContext): string {
  return tree.map((node) => printNode(node, 0, ctx, false)).join("\n")
}
