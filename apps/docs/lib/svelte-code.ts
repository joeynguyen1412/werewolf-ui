import type { ComponentSpec } from "@/lib/spec"
import { localizeCode } from "@/lib/dictionaries/samples"
import type { Lang } from "@/lib/i18n"
import { chartSampleSetup } from "@/lib/chart-samples"
import { codeSampleSetup } from "@/lib/code-samples"
import { refsIn, type AttrValue, type JsxCall, type JsxElement, type JsxNode, type JsxObject } from "@/lib/jsx-lite"
import { exampleSetup, exampleSnippets } from "@/lib/previews"
import svelteParts from "@/registry/werewolf/svelte/parts.json"

/** Every part a Svelte component ships, by name, with the folder it is imported from. */
const SVELTE_PARTS = new Map(
  Object.entries(svelteParts as Record<string, string[]>).flatMap(([folder, parts]) => parts.filter((part) => /^[A-Z]/.test(part)).map((part) => [part, folder] as const)),
)

/** Where an app's components and helpers are, as a SvelteKit app has them. */
const UI = "$lib/components/ui"
const LIB = "$lib"
const INTRINSIC = new Set(["a", "span", "div", "p", "h1", "h2", "h3", "label", "strong", "em", "code"])
/** React attribute names that Svelte writes as HTML does, on an element and on a component that passes them to one. */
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
/** React DOM events, which Svelte writes in lower case. A component's own callbacks (onSubmit, onRemove) keep their names. */
const DOM_EVENTS = new Set(["onClick", "onDoubleClick", "onKeyDown", "onKeyUp", "onFocus", "onBlur", "onMouseEnter", "onMouseLeave", "onPointerDown", "onPointerUp", "onInput"])

/** True when the component has a Svelte folder, so its page offers Svelte code. */
export function hasSvelte(spec: ComponentSpec): boolean {
  return spec.name in svelteParts
}

/**
 * readOnly is a prop of many Svelte components (Rating, Counter, NumberInput) and the HTML attribute of a native field,
 * which Input and Textarea take under its HTML name.
 */
const HTML_READONLY = new Set(["Input", "Textarea", ...INTRINSIC])

const quoteAttr = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/\{/g, "&#x7B;").replace(/\}/g, "&#x7D;")
const quoteText = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\{/g, "&#x7B;").replace(/\}/g, "&#x7D;")
const isElement = (value: AttrValue): value is JsxElement => typeof value === "object" && !Array.isArray(value) && "type" in value && value.type === "element"
const literal = (item: string | number | boolean) => (typeof item === "string" ? JSON.stringify(item) : String(item))
const isRef = (value: AttrValue): value is { ref: string } => typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 1 && typeof (value as { ref?: unknown }).ref === "string"
const isCall = (value: AttrValue): value is JsxCall => typeof value === "object" && !Array.isArray(value) && "call" in value && "args" in value
const isObject = (value: AttrValue): value is JsxObject =>
  typeof value === "object" && !Array.isArray(value) && !isRef(value) && !isElement(value) && !isCall(value) && Object.values(value).every((item) => ["string", "number", "boolean"].includes(typeof item))
const objectLiteral = (value: JsxObject) => `{ ${Object.entries(value).map(([field, item]) => `${field}: ${literal(item)}`).join(", ")} }`

/** The file a Tabler icon is in: IconArrowBackUp is icons/arrow-back-up, IconH1 is icons/h-1. */
export const iconFile = (name: string) =>
  name
    .slice("Icon".length)
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([a-zA-Z])(\d)/g, "$1-$2")
    .toLowerCase()

/** Thrown inside the printer when the tree uses a part that has no Svelte version yet. */
class NotPrintable extends Error {}

// The props that Svelte components take with bind:, so value with its setter is bind:value.
const MODELS = new Set(["value", "open", "checked", "pressed", "selectionMode", "page", "expanded", "index", "selected", "collapsed", "search", "hiddenSeries", "country", "wrap"])

const setterOf = (state: string) => `set${state[0].toUpperCase()}${state.slice(1)}`

function attribute(element: string, key: string, value: AttrValue): string {
  if (/^on[A-Z]/.test(key) && (isRef(value) || isCall(value))) {
    const name = INTRINSIC.has(element) || DOM_EVENTS.has(key) ? key.toLowerCase() : key
    if (isRef(value)) return value.ref === name ? `{${name}}` : `${name}={${value.ref}}`
    return `${name}={() => ${value.call}(${objectLiteral(value.args)})}`
  }
  const name = key === "readOnly" && HTML_READONLY.has(element) ? "readonly" : (RENAMED[key] ?? key)
  if (value === true) return name
  if (value === false) return `${name}={false}`
  if (typeof value === "string") return `${name}="${quoteAttr(value)}"`
  if (typeof value === "number") return `${name}={${value}}`
  if (Array.isArray(value)) return `${name}={[${value.map(literal).join(", ")}]}`
  // Data, state and handlers the script declares, as the React code declares them.
  if (isRef(value)) return value.ref === name ? `{${name}}` : `${name}={${value.ref}}`
  if (isObject(value)) return `${name}={${objectLiteral(value)}}`
  throw new Error(`${element}.${key} has a value the Svelte code cannot print`)
}

/**
 * The attributes of one element. A state prop with its setter (open and onOpenChange, value and onValueChange) is one
 * bind:, as Svelte writes two-way state.
 */
function attributes(element: string, entries: [string, AttrValue][]): string[] {
  const models = new Map<string, string>()
  for (const [key, value] of entries) {
    if (!isRef(value) || !MODELS.has(key)) continue
    const setter = entries.find(([other]) => other === `on${key[0].toUpperCase()}${key.slice(1)}Change`)?.[1]
    if (setter && isRef(setter) && setter.ref === setterOf(value.ref)) models.set(key, value.ref)
  }
  return entries.flatMap(([key, value]) => {
    if (models.has(key)) return [models.get(key) === key ? `bind:${key}` : `bind:${key}={${models.get(key)}}`]
    const state = /^on([A-Z]\w*)Change$/.exec(key)
    if (state && models.has(state[1][0].toLowerCase() + state[1].slice(1))) return []
    return [attribute(element, key, value)]
  })
}

/** What printing collects: the parts to import, and the snippets the markup declares at its top. */
type Context = { names: Set<string>; hoisted: string[] }

/**
 * Carousel takes its slides as a list of snippets, where React takes them as children. Each slide is a snippet at the
 * top of the markup.
 */
function carousel(node: JsxElement, pad: string, ctx: Context): string | undefined {
  if (node.name !== "Carousel" || !node.children.length || node.props.slides !== undefined) return undefined
  const slides = node.children.map((child) => {
    const name = `slide${ctx.hoisted.length + 1}`
    ctx.hoisted.push(`{#snippet ${name}()}\n${printNode(child, 1, ctx, false)}\n{/snippet}`)
    return name
  })
  return `${pad}<${[node.name, ...attributes(node.name, Object.entries(node.props)), `slides={[${slides.join(", ")}]}`].join(" ")} />`
}

const snippet = (name: string, body: string) => `{#snippet ${name}()}${body}{/snippet}`

/** The Svelte parts that take a `child` snippet, in place of React's asChild. The docs code test checks this list. */
export const SVELTE_CHILD_PARTS = new Set([
  "AlertDialogTrigger",
  "BreadcrumbLink",
  "Button",
  "ContextMenuTrigger",
  "DialogClose",
  "DialogTrigger",
  "DropdownMenuItem",
  "DropdownMenuLabel",
  "DropdownMenuTrigger",
  "FieldControl",
  "HoverCardTrigger",
  "Link",
  "NavbarBrand",
  "NavbarLink",
  "PopoverAnchor",
  "PopoverClose",
  "PopoverTrigger",
  "SheetClose",
  "SheetTrigger",
  "SidebarItem",
  "Tooltip",
])

// React parts that merge their props into their one child (Radix Slot): asChild, and FieldControl and Tooltip always.
// Svelte hands the props to a `child` snippet, which spreads them on its own element. A part with no `child` draws its
// own element from its props (BottomNavItem's link from href), so the child React wraps is left out.
const slotsChild = (node: JsxElement) => SVELTE_CHILD_PARTS.has(node.name) && (node.props.asChild === true || node.name === "FieldControl" || node.name === "Tooltip") && node.children.length === 1 && node.children[0].type === "element"

/**
 * AvatarStack takes the props of each Avatar as a list, where React takes the Avatars as children. Initials written
 * inside an Avatar go through the `avatar` snippet, which draws each one.
 */
function avatarStack(node: JsxElement, pad: string, ctx: Context): string | undefined {
  const avatars = node.children.filter((child): child is JsxElement => child.type === "element")
  if (node.name !== "AvatarStack" || !avatars.length || avatars.length !== node.children.length || avatars.some((child) => child.name !== "Avatar")) return undefined
  const props = avatars.map((avatar) => {
    const fields = Object.entries(avatar.props).map(([key, value]) => {
      if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") throw new Error(`Avatar.${key} in an AvatarStack has a value the Svelte code cannot print`)
      return `${key}: ${literal(value)}`
    })
    return `{ ${fields.join(", ")} }`
  })
  const initials = avatars.map((avatar) => avatar.children.map((child) => (child.type === "text" ? child.value : "")).join(""))
  const open = [node.name, ...attributes(node.name, Object.entries(node.props)), `avatars={[${props.join(", ")}]}`].join(" ")
  if (initials.every((text) => !text)) return `${pad}<${open} />`
  ctx.names.add("Avatar")
  return `${pad}<${open}>\n${pad}  {#snippet avatar(props, index)}<Avatar {...props}>{${JSON.stringify(initials)}[index]}</Avatar>{/snippet}\n${pad}</${node.name}>`
}

function printNode(node: JsxNode, depth: number, ctx: Context, inline: boolean): string {
  const pad = inline ? "" : "  ".repeat(depth)
  if (node.type === "text") return pad + quoteText(node.value)
  if (!INTRINSIC.has(node.name)) {
    if (!SVELTE_PARTS.has(node.name) && !/^Icon[A-Z]/.test(node.name)) throw new NotPrintable(node.name)
    ctx.names.add(node.name)
  }
  const stack = avatarStack(node, pad, ctx) ?? carousel(node, pad, ctx)
  if (stack) return stack
  // NavbarMenu takes the icon before its label as a snippet, where React reads it from its first child.
  if (node.props.asChild === true && !SVELTE_CHILD_PARTS.has(node.name)) {
    const { asChild: _, ...props } = node.props
    return printNode({ ...node, props, children: [] }, depth, ctx, inline)
  }
  const first = node.children[0]
  if (node.name === "NavbarMenu" && first?.type === "element" && /^Icon[A-Z]/.test(first.name) && node.props.icon === undefined) {
    return printNode({ ...node, props: { ...node.props, icon: first }, children: node.children.slice(1) }, depth, ctx, inline)
  }
  if (slotsChild(node)) {
    const child = node.children[0] as JsxElement
    const own = Object.entries(node.props).filter(([key, value]) => key !== "asChild" && !isElement(value))
    const ownSlots = Object.entries(node.props).filter(([, value]) => isElement(value)) as [string, JsxElement][]
    const snippets = ownSlots.map(([key, value]) => snippet(key, printNode(value, 0, ctx, true)))
    // The child's own attributes follow the props it is given, so they win, as the child's props do over Slot's in React.
    const spread = printNode(child, depth + 2, ctx, inline).replace(new RegExp(`^(\\s*<${child.name})`), "$1 {...props}")
    const open = [node.name, ...attributes(node.name, own)].join(" ")
    if (inline) return `<${open}>${snippets.join("")}{#snippet child({ props })}${spread}{/snippet}</${node.name}>`
    return `${pad}<${open}>\n${snippets.map((line) => `${pad}  ${line}\n`).join("")}${pad}  {#snippet child({ props })}\n${spread}\n${pad}  {/snippet}\n${pad}</${node.name}>`
  }
  const entries = Object.entries(node.props)
  // A React prop that takes a node is a snippet of the same name in Svelte.
  const slots = entries.filter(([, value]) => isElement(value)) as [string, JsxElement][]
  const open = [node.name, ...attributes(node.name, entries.filter(([, value]) => !isElement(value)))].join(" ")
  if (!slots.length && !node.children.length) return `${pad}<${open} />`
  // Text beside other content goes on one line: JSX drops the line breaks around it, Svelte would keep a space.
  const textual = node.children.some((child) => child.type === "text")
  if (inline || (textual && (slots.length > 0 || node.children.length > 1))) {
    const inner = [...slots.map(([key, value]) => snippet(key, printNode(value, 0, ctx, true))), ...node.children.map((child) => printNode(child, 0, ctx, true))]
    return `${pad}<${open}>${inner.join("")}</${node.name}>`
  }
  if (!slots.length && textual) return `${pad}<${open}>${quoteText((node.children[0] as { value: string }).value)}</${node.name}>`
  const inner = [
    ...slots.map(([key, value]) => `${pad}  {#snippet ${key}()}\n${printNode(value, depth + 2, ctx, false)}\n${pad}  {/snippet}`),
    ...node.children.map((child) => printNode(child, depth + 1, ctx, false)),
  ]
  return `${pad}<${open}>\n${inner.join("\n")}\n${pad}</${node.name}>`
}

/**
 * The tree as a Svelte component, with the data, state and handlers it names declared in the script as the React code
 * declares them, or undefined when it uses a part that has no Svelte version yet; the Code tab then shows React for that
 * cell. Imports are written as in a SvelteKit app, from `$lib`.
 */
export function svelteCode(tree: JsxNode[], lang: Lang = "en"): string | undefined {
  const names = new Set<string>()
  const ctx: Context = { names, hoisted: [] }
  let markup: string
  try {
    markup = tree.map((node) => printNode(node, 0, ctx, false)).join("\n")
  } catch (error) {
    if (error instanceof NotPrintable) return undefined
    throw error
  }
  const roots = new Set([...refsIn(tree)].map((ref) => ref.split(".")[0]))
  const setup = exampleSetup(roots, lang, "svelte")
  const { snippets, parts } = exampleSnippets(roots)
  for (const part of parts) names.add(part)
  const icons = [...names].filter((name) => /^Icon[A-Z]/.test(name)).sort()
  const byModule = new Map<string, Set<string>>()
  const add = (from: string, name: string) => byModule.set(from, (byModule.get(from) ?? new Set()).add(name))
  for (const name of names) if (!/^Icon[A-Z]/.test(name)) add(`${UI}/${SVELTE_PARTS.get(name)}`, name)
  if (roots.has("toast")) add(`${UI}/toast`, "toast")
  if (roots.has("emojiCategoriesVi")) add(`${LIB}/emoji-data`, "EMOJI_CATEGORIES")
  const imports = [
    ...icons.map((name) => `import ${name} from "@tabler/icons-svelte-runes/icons/${iconFile(name)}"`),
    ...[...byModule]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([from, parts]) => `import { ${[...parts].sort((a, b) => a.localeCompare(b)).join(", ")} } from "${from}"`),
  ]
  const declarations = [...chartSampleSetup(roots), ...codeSampleSetup(roots), ...setup].map((line) => line.replace(/;$/, "").replace('from "@/components/ui/', `from "${UI}/`))
  const typeImports = declarations.filter((line) => line.startsWith("import "))
  const script = [...imports, ...typeImports, ...(declarations.length > typeImports.length ? [""] : []), ...declarations.filter((line) => !line.startsWith("import "))]
  const indent = (block: string) => block.split("\n").map((line) => (line ? `  ${line}` : line)).join("\n")
  const source = [...(script.length ? ['<script lang="ts">', ...script.map(indent), "</script>", ""] : []), ...([...snippets, ...ctx.hoisted].length ? [...snippets, ...ctx.hoisted, ""] : []), markup].join("\n")
  return localizeCode(source, lang)
}
