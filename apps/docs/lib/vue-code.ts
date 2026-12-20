import type { ComponentSpec } from "@/lib/spec"
import { localizeCode } from "@/lib/dictionaries/samples"
import type { Lang } from "@/lib/i18n"
import { chartSamples, chartSampleSetup } from "@/lib/chart-samples"
import type { AttrValue, JsxElement, JsxNode, JsxObject } from "@/lib/jsx-lite"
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
 * the Vue Input takes under its HTML name.
 */
const HTML_READONLY = new Set(["Input", ...INTRINSIC])

const kebab = (name: string) => (/^(?:aria|data)-/.test(name) ? name : name.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`))
const quoteAttr = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;")
const quoteText = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\{\{/g, "{{ '{{' }}")
const isElement = (value: AttrValue): value is JsxElement => typeof value === "object" && !Array.isArray(value) && "type" in value && value.type === "element"
const literal = (item: string | number | boolean) => (typeof item === "string" ? `'${item.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'` : String(item))
const isRef = (value: AttrValue): value is { ref: string } => typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 1 && typeof (value as { ref?: unknown }).ref === "string"
const isObject = (value: AttrValue): value is JsxObject =>
  typeof value === "object" && !Array.isArray(value) && !isRef(value) && !isElement(value) && !("call" in value) && Object.values(value).every((item) => ["string", "number", "boolean"].includes(typeof item))

/** Thrown inside the printer when the tree uses something the Vue code cannot show without its own script. */
class NotPrintable extends Error {}

// Sample data a chart example names, which the Vue code declares in its script as the React code does.
const SAMPLES = new Set(Object.keys(chartSamples))

function attribute(element: string, key: string, value: AttrValue, refs: Set<string>): string {
  const name = key === "readOnly" && HTML_READONLY.has(element) ? "readonly" : (RENAMED[key] ?? kebab(key))
  if (value === true) return name
  if (value === false) return `:${name}="false"`
  if (typeof value === "string") return `${name}="${quoteAttr(value)}"`
  if (typeof value === "number") return `:${name}="${value}"`
  if (Array.isArray(value)) return `:${name}="${quoteAttr(`[${value.map(literal).join(", ")}]`)}"`
  if (isRef(value) && SAMPLES.has(value.ref)) {
    refs.add(value.ref)
    return `:${name}="${value.ref}"`
  }
  if (isObject(value)) return `:${name}="${quoteAttr(`{ ${Object.entries(value).map(([field, item]) => `${field}: ${literal(item)}`).join(", ")} }`)}"`
  // A name from the example's script, a handler or an object: the React code declares them, a template alone cannot.
  throw new NotPrintable(key)
}

function printNode(node: JsxNode, depth: number, names: Set<string>, inline: boolean, refs: Set<string>): string {
  const pad = inline ? "" : "  ".repeat(depth)
  if (node.type === "text") return pad + quoteText(node.value)
  if (!INTRINSIC.has(node.name)) {
    if (!VUE_PARTS.has(node.name) && !/^Icon[A-Z]/.test(node.name)) throw new NotPrintable(node.name)
    names.add(node.name)
  }
  const entries = Object.entries(node.props)
  // A React prop that takes a node is a slot of the same name in Vue.
  const slots = entries.filter(([, value]) => isElement(value)) as [string, JsxElement][]
  const open = [node.name, ...entries.filter(([, value]) => !isElement(value)).map(([key, value]) => attribute(node.name, key, value, refs))].join(" ")
  if (!slots.length && !node.children.length) return `${pad}<${open} />`
  // Text beside other content goes on one line: JSX drops the line breaks around it, a Vue template would keep a space.
  const textual = node.children.some((child) => child.type === "text")
  if (inline || (textual && (slots.length > 0 || node.children.length > 1))) {
    const inner = [
      ...slots.map(([key, value]) => `<template #${kebab(key)}>${printNode(value, 0, names, true, refs)}</template>`),
      ...node.children.map((child) => printNode(child, 0, names, true, refs)),
    ]
    return `${pad}<${open}>${inner.join("")}</${node.name}>`
  }
  if (!slots.length && textual) return `${pad}<${open}>${quoteText((node.children[0] as { value: string }).value)}</${node.name}>`
  const inner = [
    ...slots.map(([key, value]) => `${pad}  <template #${kebab(key)}>\n${printNode(value, depth + 2, names, false, refs)}\n${pad}  </template>`),
    ...node.children.map((child) => printNode(child, depth + 1, names, false, refs)),
  ]
  return `${pad}<${open}>\n${inner.join("\n")}\n${pad}</${node.name}>`
}

/**
 * The tree as a Vue single-file component, or undefined when the Vue code would need a script of its own (state,
 * handlers, sample data) or a part that has no Vue version yet; the Code tab then shows React for that cell.
 */
export function vueCode(tree: JsxNode[], lang: Lang = "en"): string | undefined {
  const names = new Set<string>()
  const refs = new Set<string>()
  let template: string
  try {
    template = tree.map((node) => printNode(node, 1, names, false, refs)).join("\n")
  } catch (error) {
    if (error instanceof NotPrintable) return undefined
    throw error
  }
  const byModule = new Map<string, Set<string>>()
  for (const name of names) {
    const from = /^Icon[A-Z]/.test(name) ? ICONS : `@/components/ui/${VUE_PARTS.get(name)}`
    byModule.set(from, (byModule.get(from) ?? new Set()).add(name))
  }
  const imports = [...byModule]
    .sort(([a], [b]) => (a.startsWith("@/") === b.startsWith("@/") ? a.localeCompare(b) : a.startsWith("@/") ? 1 : -1))
    .map(([from, parts]) => `import { ${[...parts].sort().join(", ")} } from "${from}"`)
  const script = [...imports, ...chartSampleSetup(refs).map((line) => line.replace(/;$/, ""))]
  const source = [...(script.length ? ['<script setup lang="ts">', ...script, "</script>", ""] : []), "<template>", template, "</template>"].join("\n")
  return localizeCode(source, lang)
}
