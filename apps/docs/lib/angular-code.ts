import { localizeCode } from "@/lib/dictionaries/samples"
import type { Lang } from "@/lib/i18n"
import { chartSampleSetup } from "@/lib/chart-samples"
import { codeSampleSetup } from "@/lib/code-samples"
import { refsIn, type AttrValue, type JsxCall, type JsxElement, type JsxNode, type JsxObject } from "@/lib/jsx-lite"
import { sampleTasks } from "@/lib/example-scope"
import { exampleSetup } from "@/lib/previews"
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
  BreadcrumbLink: "a",
  BreadcrumbPage: "span",
  BreadcrumbEllipsis: "span",
  TooltipGroup: "ng-container",
  SidebarProvider: "ng-container",
  SidebarInset: "main",
  Dialog: "ng-container",
  AlertDialog: "ng-container",
  Sheet: "ng-container",
  Popover: "ng-container",
  HoverCard: "ng-container",
  DropdownMenu: "ng-container",
  DropdownMenuSub: "ng-container",
  ContextMenu: "ng-container",
  ContextMenuSub: "ng-container",
  DialogTrigger: "button",
  DialogClose: "button",
  AlertDialogTrigger: "button",
  SheetTrigger: "button",
  SheetClose: "button",
  PopoverTrigger: "button",
  PopoverClose: "button",
  DropdownMenuTrigger: "button",
}

/** Drawn at the end of the page while its overlay is open, which `*wwPortal` does. */
const PORTALED = new Set(["DialogContent", "AlertDialogContent", "SheetContent", "PopoverContent", "HoverCardContent", "DropdownMenuContent", "DropdownMenuSubContent", "ContextMenuContent", "ContextMenuSubContent", "SelectContent"])
/** What is inside stands in a template: it is drawn in two places, once per opening, or in the order of the list. A Carousel has one for each slide. */
const IN_TEMPLATE = new Set(["NavbarLinks", "Sidebar", "CommandDialog", "SortableListItem"])
/** The parts that go on a Button, whose look they set. */
const ON_BUTTON = new Set(["AlertDialogAction", "AlertDialogCancel", "ToastAction"])

const INTRINSIC = new Set(["a", "span", "div", "p", "h1", "h2", "h3", "label", "strong", "em", "b", "code", "img", "video", "source", "ul", "li", "form", "button", "svg"])
const VOID = new Set(["img", "source", "input", "br", "hr"])
/** React attribute names that an Angular template writes as HTML does. */
const RENAMED: Record<string, string> = {
  className: "class",
  overlayClassName: "overlayClass",
  htmlFor: "for",
  autoFocus: "autofocus",
  autoComplete: "autocomplete",
  tabIndex: "tabindex",
  readOnly: "readonly",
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

// A class like [&_th]:px-sm keeps its plain &, because Tailwind reads the source as text and would miss the class.
const quoteAttr = (value: string) => value.replace(/&(?=[#\w])(?!_)/g, "&amp;").replace(/"/g, "&quot;")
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

/** What a component takes as data where React takes children, or the other way round. Each returns its tag, printed. */
type Special = (node: JsxElement, pad: string, ctx: AngularContext) => string | undefined

/**
 * AvatarStack takes the props of each Avatar as a list, where React takes the Avatars as children. Initials written
 * inside an Avatar go in a template that draws each one.
 */
const avatarStack: Special = (node, pad, ctx) => {
  const avatars = node.children.filter((child): child is JsxElement => child.type === "element")
  if (!avatars.length || avatars.length !== node.children.length || avatars.some((child) => child.name !== "Avatar")) return undefined
  const initials = avatars.map((avatar) => avatar.children.map((child) => (child.type === "text" ? child.value : "")).join(""))
  const props = avatars.map((avatar) => objectLiteral(avatar.props as JsxObject))
  const open = ["ww-avatar-stack", ...attributes(node.name, Object.entries(node.props), ctx), `[avatars]="${quoteAttr(`[${props.join(", ")}]`)}"`].join(" ")
  if (initials.every((text) => !text)) return `${pad}<${open} />`
  ctx.names.add("Avatar")
  const fields = [...new Set(avatars.flatMap((avatar) => Object.keys(avatar.props)))].map((key) => `[${key}]="person.${key}"`)
  const drawn = `<ww-avatar ${fields.join(" ")}>{{ [${initials.map(literal).join(", ")}][index] }}</ww-avatar>`
  return `${pad}<${open}>\n${pad}  <ng-template #avatar let-person let-index="index">${drawn}</ng-template>\n${pad}</ww-avatar-stack>`
}

/** A task keeps the label of its action, and one template draws it for every task that has one. */
const checklist: Special = (node, pad, ctx) => {
  const { items } = node.props
  if (!isRef(items) || !sampleTasks[items.ref]?.some((task) => task.action)) return undefined
  ctx.names.add("Button")
  const action = '<ng-template #action let-item><button wwButton size="sm" variant="secondary">{{ item.action }}</button></ng-template>'
  return `${pad}<${["ww-checklist", ...attributes(node.name, Object.entries(node.props), ctx)].join(" ")}>\n${pad}  ${action}\n${pad}</ww-checklist>`
}

const SPECIAL: Record<string, Special> = { AvatarStack: avatarStack, Checklist: checklist }

/** What printing collects (the parts, icons and helpers to import), and which names are state (signals) or handlers that take nothing. */
export type AngularContext = { names: Set<string>; state: Set<string>; bare?: Set<string>; portalFrom?: string }

const lower = (name: string) => name[0].toLowerCase() + name.slice(1)

/** A React default<Prop> is the prop itself in Angular: a value with no two-way binding is where the control starts. */
const inputName = (key: string) => (/^default(?!Size)[A-Z]/.test(key) ? lower(key.slice("default".length)) : (RENAMED[key] ?? key))

function attribute(element: string, key: string, value: AttrValue, ctx: AngularContext, prefix = ""): string {
  if (/^on[A-Z]/.test(key) && (isRef(value) || isCall(value))) {
    const event = DOM_EVENTS.has(key) ? key.slice(2).toLowerCase() : lower(key.slice(2))
    return `(${event})="${quoteAttr(isRef(value) ? `${value.ref}(${ctx.bare?.has(value.ref) ? "" : "$event"})` : `${value.call}(${objectLiteral(value.args)})`)}"`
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
  const special = SPECIAL[node.name]?.(node, pad, ctx)
  if (special) return special
  // NavbarMenu takes the icon before its label as a template, where React reads it from its first child.
  const [first, ...others] = node.children
  if (node.name === "NavbarMenu" && first?.type === "element" && /^Icon[A-Z]/.test(first.name)) node = { ...node, props: { ...node.props, icon: first }, children: others }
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
  // FieldControl always is that. A component that draws its own link from its props has no use for the child.
  const merges = !tag.startsWith("ww-") && (node.props.asChild === true || node.name === "FieldControl")
  if (merges && child) return printNode(child, depth, ctx, inline, [...extra, ...marker, ...plain])
  // A React prop that takes a node is a template of the same name.
  const slots = entries.filter(([, value]) => isElement(value)) as [string, JsxElement][]
  if (PORTALED.has(node.name)) {
    marker.push("*wwPortal")
    ctx.names.add("Portal")
    ctx.portalFrom = ANGULAR_PARTS.get(node.name)!.folder
  }
  if (ON_BUTTON.has(node.name)) {
    marker.unshift("wwButton")
    ctx.names.add("Button")
  }
  if (node.name === "FieldLabel") ctx.names.add("Label")
  if (tag.startsWith("ww-") && node.props.asChild === true) node = { ...node, children: [] }
  const open = [tag, ...marker, ...extra, ...plain].join(" ")
  if (!slots.length && !node.children.length) return tag.startsWith("ww-") || VOID.has(tag) ? `${pad}<${open} />` : `${pad}<${open}></${tag}>`
  const templates = node.name === "Carousel" ? node.children.map((slide) => [slide]) : IN_TEMPLATE.has(node.name) ? [node.children] : undefined
  if (templates) {
    if (node.name === "Carousel") ctx.names.add("CarouselSlide")
    const drawn = templates.map((items) => `${pad}  <ng-template${node.name === "Carousel" ? " wwCarouselSlide" : ""}>\n${items.map((item) => printNode(item, depth + 2, ctx, false)).join("\n")}\n${pad}  </ng-template>`)
    return `${pad}<${open}>\n${drawn.join("\n")}\n${pad}</${tag}>`
  }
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

/** Where an app's components and helpers are, as `werewolf-ui init` sets them up in an Angular app. */
const UI = "@/components/ui"
const LIB = "@/lib"

/**
 * The tree as an Angular component, with the data, state and handlers it names as fields of the class, or undefined when
 * it uses a part that has no Angular version yet; the Code tab then shows React for that cell.
 */
export function angularCode(tree: JsxNode[], lang: Lang = "en"): string | undefined {
  const roots = new Set([...refsIn(tree)].map((ref) => ref.split(".")[0]))
  // A value over several lines comes as several entries, so each goes back to the declaration it belongs to.
  const setup = exampleSetup(roots, lang, "angular").reduce<string[]>((all, line) => (/^(?:const|import) /.test(line) || !all.length ? [...all, line] : [...all.slice(0, -1), `${all.at(-1)}\n${line}`]), [])
  const state = new Set(setup.flatMap((line) => /^const (\w+) = signal\(/.exec(line)?.[1] ?? []))
  const bare = new Set(setup.flatMap((line) => /^const (\w+) = \(\) =>/.exec(line)?.[1] ?? []))
  const ctx: AngularContext = { names: new Set(), state, bare }
  let template: string
  try {
    template = angularTemplate(tree, ctx)
  } catch (error) {
    if (error instanceof NotPrintable) return undefined
    throw error
  }

  const lines = [...chartSampleSetup(roots), ...codeSampleSetup(roots), ...setup].flatMap((block) => block.split(/\n(?=const )/)).map((line) => line.replace(/;$/, "").replace('from "@/components/ui/', `from "${UI}/`))
  const declarations = lines.filter((line) => !line.startsWith("import "))
  const nameOf = (line: string) => /^const (\w+)/.exec(line)?.[1] ?? ""
  // What the template reads is a field. What only another declaration reads stays a constant of the file.
  const read = (name: string) => new RegExp(`\\b${name}\\b`).test(template)
  const shared = declarations.filter((line) => declarations.some((other) => other !== line && !other.includes(`this.${nameOf(line)}`) && new RegExp(`\\b${nameOf(line)}\\b`).test(other)))
  const constants = declarations.filter((line) => shared.includes(line) || !read(nameOf(line)))
  const icons = [...new Set([...ctx.names, ...declarations.flatMap((line) => line.match(/\bIcon[A-Z]\w*/g) ?? [])])].filter((name) => /^Icon[A-Z]/.test(name)).sort()
  const fields = [
    ...icons.filter(read).map((name) => `readonly ${name} = ${name}`),
    ...shared.filter((line) => read(nameOf(line))).map((line) => `readonly ${nameOf(line)} = ${nameOf(line)}`),
    ...declarations.filter((line) => !constants.includes(line)).map((line) => line.replace(/^const /, "readonly ")),
    ...(roots.has("toast") ? ["readonly toast = toast"] : []),
  ]

  const byModule = new Map<string, Set<string>>()
  const add = (from: string, name: string) => byModule.set(from, (byModule.get(from) ?? new Set()).add(name))
  const parts = [...ctx.names].filter((name) => !/^Icon[A-Z]/.test(name)).sort()
  for (const name of parts) add(name === "Icon" ? `${LIB}/icon` : `${UI}/${name === "Portal" ? ctx.portalFrom : ANGULAR_PARTS.get(name)!.folder}`, name)
  if (roots.has("toast")) add(`${UI}/toast`, "toast")
  if (declarations.some((line) => line.includes("CodeBlockHighlighter"))) add(`${UI}/code-block`, "type CodeBlockHighlighter")
  if (declarations.some((line) => line.includes("EMOJI_CATEGORIES"))) add(`${LIB}/emoji-data`, "EMOJI_CATEGORIES")
  const indent = (block: string, by: string) => block.split("\n").map((line) => (line ? by + line : line)).join("\n")
  const source = [
    `import { ${["Component", ...(state.size ? ["signal"] : [])].join(", ")} } from "@angular/core"`,
    ...(icons.length ? [`import { ${icons.join(", ")} } from "@tabler/icons-angular"`] : []),
    ...[...byModule].sort(([a], [b]) => a.localeCompare(b)).map(([from, names]) => `import { ${[...names].sort((a, b) => a.localeCompare(b)).join(", ")} } from "${from}"`),
    ...lines.filter((line) => line.startsWith("import ")),
    "",
    ...(constants.length ? [...constants, ""] : []),
    "@Component({",
    '  selector: "app-example",',
    ...(parts.length ? [`  imports: [${parts.join(", ")}],`] : []),
    "  template: `",
    indent(template.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${"), "    "),
    "  `,",
    "})",
    ...(fields.length ? ["export class Example {", ...fields.map((field) => indent(field, "  ")), "}"] : ["export class Example {}"]),
  ].join("\n")
  return localizeCode(source, lang)
}
