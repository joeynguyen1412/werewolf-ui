import type { ComponentSpec } from "@/lib/spec"
import { localizeCode } from "@/lib/dictionaries/samples"
import type { Lang } from "@/lib/i18n"
import { chartSampleSetup } from "@/lib/chart-samples"
import { codeSampleSetup } from "@/lib/code-samples"
import { sampleSteps, sampleTasks } from "@/lib/example-scope"
import { refsIn, type AttrValue, type JsxCall, type JsxElement, type JsxNode, type JsxObject } from "@/lib/jsx-lite"
import { exampleSetup, stepIconsName, taskActionsName } from "@/lib/previews"
import vueParts from "@/registry/werewolf/vue/parts.json"

/** Every part a Vue component ships, by name, with the folder it is imported from. */
const VUE_PARTS = new Map(Object.entries(vueParts as Record<string, string[]>).flatMap(([folder, parts]) => parts.map((part) => [part, folder] as const)))

const ICONS = "@tabler/icons-vue"
const INTRINSIC = new Set(["a", "span", "div", "p", "h1", "h2", "h3", "label", "strong", "em", "code"])
/** React attribute names that Vue templates spell as HTML does. */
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

/** True when the component has a Vue folder, so its page offers Vue code. */
export function hasVue(spec: ComponentSpec): boolean {
  return spec.name in vueParts
}

/**
 * readOnly is a prop of many Vue components (Rating, Counter, Checklist) and the HTML attribute of a native field, which
 * Input and Textarea take under its HTML name.
 */
const HTML_READONLY = new Set(["Input", "Textarea", ...INTRINSIC])

const kebab = (name: string) => (/^(?:aria|data)-/.test(name) ? name : name.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`))
const quoteAttr = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;")
const quoteText = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\{\{/g, "{{ '{{' }}")
const isElement = (value: AttrValue): value is JsxElement => typeof value === "object" && !Array.isArray(value) && "type" in value && value.type === "element"
const literal = (item: string | number | boolean) => (typeof item === "string" ? `'${item.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'` : String(item))
const isRef = (value: AttrValue): value is { ref: string } => typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 1 && typeof (value as { ref?: unknown }).ref === "string"
const isCall = (value: AttrValue): value is JsxCall => typeof value === "object" && !Array.isArray(value) && "call" in value && "args" in value
const isObject = (value: AttrValue): value is JsxObject =>
  typeof value === "object" && !Array.isArray(value) && !isRef(value) && !isElement(value) && !isCall(value) && Object.values(value).every((item) => ["string", "number", "boolean"].includes(typeof item))
const objectLiteral = (value: JsxObject) => `{ ${Object.entries(value).map(([field, item]) => `${field}: ${literal(item)}`).join(", ")} }`

/** Thrown inside the printer when the tree uses a part that has no Vue version yet. */
class NotPrintable extends Error {}

// The props that Vue components take with v-model, so onValueChange is @update:value and value with its setter is
// v-model:value.
const MODELS = new Set(["value", "open", "checked", "pressed", "selectionMode", "page", "expanded", "index", "selected", "collapsed", "search", "hiddenSeries", "country", "wrap"])
// Callbacks whose Vue event has another name.
const EVENTS: Record<string, string> = { onValueCommit: "commit" }

/** The Vue event for a React callback prop: onRemove is remove, onValueChange is update:value. */
function eventName(key: string): string {
  if (EVENTS[key]) return EVENTS[key]
  const name = key[2].toLowerCase() + key.slice(3)
  const model = name.endsWith("Change") ? name.slice(0, -"Change".length) : ""
  return model && MODELS.has(model) ? `update:${kebab(model)}` : kebab(name)
}

// A React part that turns a control on when it gets a callback, where the Vue part takes a prop for it: a TableHead
// with onSort is a sort button, a Vue TableHead needs sortable.
const SWITCHED_BY: Record<string, Record<string, string>> = { TableHead: { onSort: "sortable" } }

const setterOf = (state: string) => `set${state[0].toUpperCase()}${state.slice(1)}`

function attribute(element: string, key: string, value: AttrValue): string {
  if (/^on[A-Z]/.test(key) && (isRef(value) || isCall(value))) {
    const handler = isRef(value) ? value.ref : `${value.call}(${objectLiteral(value.args)})`
    return `@${eventName(key)}="${quoteAttr(handler)}"`
  }
  const name = key === "readOnly" && HTML_READONLY.has(element) ? "readonly" : (RENAMED[key] ?? kebab(key))
  if (value === true) return name
  if (value === false) return `:${name}="false"`
  if (typeof value === "string") return `${name}="${quoteAttr(value)}"`
  if (typeof value === "number") return `:${name}="${value}"`
  if (Array.isArray(value)) return `:${name}="${quoteAttr(`[${value.map(literal).join(", ")}]`)}"`
  // Data, state and handlers the script declares, as the React code declares them.
  if (isRef(value)) return `:${name}="${value.ref}"`
  if (isObject(value)) return `:${name}="${quoteAttr(objectLiteral(value))}"`
  throw new Error(`${element}.${key} has a value the Vue code cannot print`)
}

/**
 * The attributes of one element. A state prop with its setter (open and onOpenChange, value and onValueChange) is one
 * v-model, as Vue writes two-way state.
 */
function attributes(element: string, entries: [string, AttrValue][]): string[] {
  const models = new Map<string, string>()
  for (const [key, value] of entries) {
    if (!isRef(value) || !MODELS.has(key)) continue
    const setter = entries.find(([other]) => other === `on${key[0].toUpperCase()}${key.slice(1)}Change`)?.[1]
    if (setter && isRef(setter) && setter.ref === setterOf(value.ref)) models.set(key, value.ref)
  }
  const switched = Object.entries(SWITCHED_BY[element] ?? {}).flatMap(([callback, prop]) => (entries.some(([key]) => key === callback) && !entries.some(([key]) => key === prop) ? [prop] : []))
  return [...switched, ...entries.flatMap(([key, value]) => {
    if (models.has(key)) return [`v-model:${kebab(key)}="${models.get(key)}"`]
    const state = /^on([A-Z]\w*)Change$/.exec(key)
    if (state && models.has(state[1][0].toLowerCase() + state[1].slice(1))) return []
    return [attribute(element, key, value)]
  })]
}

/**
 * The slots Vue fills where a React item array carries elements: a step's icon, a task's action, a typing user's avatar.
 * The script declares the icons and labels they read.
 */
function dataSlots(element: JsxElement, names: Set<string>): string[] {
  const ref = (key: string) => {
    const value = element.props[key]
    return value !== undefined && isRef(value) ? value.ref : undefined
  }
  const steps = ref("steps")
  if (element.name === "Stepper" && steps && sampleSteps[steps]?.some((step) => step.icon)) {
    return [`<template #icon="{ step }"><component :is="${stepIconsName(steps)}[step.id]" :size="16" /></template>`]
  }
  const items = ref("items")
  if (element.name === "Checklist" && items && sampleTasks[items]?.some((task) => task.action)) {
    names.add("Button")
    return [`<template #action="{ item }"><Button size="sm" variant="secondary">{{ ${taskActionsName(items)}[item.id] }}</Button></template>`]
  }
  if (element.name === "MessageList" && ref("typingUsers") === "typingPeople") {
    names.add("Avatar")
    return ['<template #typing-user-avatar="{ user }"><Avatar alt="" :color="typingAvatars[user.name].color">{{ typingAvatars[user.name].initials }}</Avatar></template>']
  }
  return []
}

function printNode(node: JsxNode, depth: number, names: Set<string>, inline: boolean): string {
  const pad = inline ? "" : "  ".repeat(depth)
  if (node.type === "text") return pad + quoteText(node.value)
  if (!INTRINSIC.has(node.name)) {
    if (!VUE_PARTS.has(node.name) && !/^Icon[A-Z]/.test(node.name)) throw new NotPrintable(node.name)
    names.add(node.name)
  }
  const entries = Object.entries(node.props)
  // A React prop that takes a node is a slot of the same name in Vue.
  const slots = entries.filter(([, value]) => isElement(value)) as [string, JsxElement][]
  const open = [node.name, ...attributes(node.name, entries.filter(([, value]) => !isElement(value)))].join(" ")
  const filled = dataSlots(node, names)
  if (filled.length) {
    const inner = [...slots.map(([key, value]) => `<template #${kebab(key)}>${printNode(value, 0, names, true)}</template>`), ...filled]
    return `${pad}<${open}>\n${inner.map((slot) => `${pad}  ${slot}`).join("\n")}${node.children.length ? `\n${node.children.map((child) => printNode(child, depth + 1, names, false)).join("\n")}` : ""}\n${pad}</${node.name}>`
  }
  if (!slots.length && !node.children.length) return `${pad}<${open} />`
  // Text beside other content goes on one line: JSX drops the line breaks around it, a Vue template would keep a space.
  const textual = node.children.some((child) => child.type === "text")
  if (inline || (textual && (slots.length > 0 || node.children.length > 1))) {
    const inner = [
      ...slots.map(([key, value]) => `<template #${kebab(key)}>${printNode(value, 0, names, true)}</template>`),
      ...node.children.map((child) => printNode(child, 0, names, true)),
    ]
    return `${pad}<${open}>${inner.join("")}</${node.name}>`
  }
  if (!slots.length && textual) return `${pad}<${open}>${quoteText((node.children[0] as { value: string }).value)}</${node.name}>`
  const inner = [
    ...slots.map(([key, value]) => `${pad}  <template #${kebab(key)}>\n${printNode(value, depth + 2, names, false)}\n${pad}  </template>`),
    ...node.children.map((child) => printNode(child, depth + 1, names, false)),
  ]
  return `${pad}<${open}>\n${inner.join("\n")}\n${pad}</${node.name}>`
}

/**
 * The tree as a Vue single-file component, with the data, state and handlers it names declared in the script as the
 * React code declares them, or undefined when it uses a part that has no Vue version yet; the Code tab then shows React
 * for that cell.
 */
export function vueCode(tree: JsxNode[], lang: Lang = "en"): string | undefined {
  const names = new Set<string>()
  let template: string
  try {
    template = tree.map((node) => printNode(node, 1, names, false)).join("\n")
  } catch (error) {
    if (error instanceof NotPrintable) return undefined
    throw error
  }
  const roots = new Set([...refsIn(tree)].map((ref) => ref.split(".")[0]))
  const setup = exampleSetup(roots, lang, "vue")
  // The icons a step set's slot draws, imported like the template's own.
  for (const name of Object.keys(sampleSteps).filter((set) => roots.has(set))) for (const step of sampleSteps[name]) if (step.icon) names.add(step.icon)
  const byModule = new Map<string, Set<string>>()
  const add = (from: string, name: string) => byModule.set(from, (byModule.get(from) ?? new Set()).add(name))
  for (const name of names) add(/^Icon[A-Z]/.test(name) ? ICONS : `@/components/ui/${VUE_PARTS.get(name)}`, name)
  if (roots.has("toast")) add("@/components/ui/toast", "toast")
  const vue = [...(setup.some((line) => /\bref\(/.test(line)) ? ["ref"] : []), ...(setup.some((line) => /: Record<string, Component>/.test(line)) ? ["type Component"] : [])]
  if (vue.length) byModule.set("vue", new Set(vue))
  if (roots.has("emojiCategoriesVi")) add("@/lib/emoji-data", "EMOJI_CATEGORIES")
  const imports = [...byModule]
    .sort(([a], [b]) => (a.startsWith("@/") === b.startsWith("@/") ? a.localeCompare(b) : a.startsWith("@/") ? 1 : -1))
    .map(([from, parts]) => `import { ${[...parts].sort((a, b) => a.replace(/^type /, "").localeCompare(b.replace(/^type /, ""))).join(", ")} } from "${from}"`)
  const declarations = [...chartSampleSetup(roots), ...codeSampleSetup(roots), ...setup].map((line) => line.replace(/;$/, ""))
  const typeImports = declarations.filter((line) => line.startsWith("import "))
  const script = [...imports, ...typeImports, ...(declarations.length > typeImports.length ? [""] : []), ...declarations.filter((line) => !line.startsWith("import "))]
  const source = [...(script.length ? ['<script setup lang="ts">', ...script, "</script>", ""] : []), "<template>", template, "</template>"].join("\n")
  return localizeCode(source, lang)
}
