import { cloneElement, type ReactElement } from "react"

import type { Lang } from "@/lib/i18n"
import type { AttrValue, JsxElement, JsxNode } from "@/lib/jsx-lite"
import samples from "./vi-copy/samples.json"

const viSamples = samples as Record<string, string>

const TEXT_ATTRS = new Set([
  "placeholder",
  "title",
  "label",
  "description",
  "content",
  "emptyText",
  "aria-label",
  "alt",
  "triggerLabel",
  "removeLabel",
  "tooltipLabel",
  "itemLabel",
  "valueText",
  "rangeStartLabel",
  "rangeEndLabel",
  // MessageBubble, MessageList, AttachmentPreview and ConversationList sample text.
  "author",
  "preview",
  "time",
  "typingLabel",
  "typing",
  "error",
])

const PREFIXES: [string, string][] = [
  ["Actions for ", "Thao tác cho "],
  ["More actions for ", "Thêm thao tác cho "],
]

export function sampleText(text: string, lang: Lang = "vi"): string {
  if (lang !== "vi") return text
  if (text.startsWith("data:") || text.includes("base64,")) return text
  if (viSamples[text]) return viSamples[text]
  for (const [prefix, next] of PREFIXES) {
    if (text.startsWith(prefix)) return next + text.slice(prefix.length)
  }
  return text
}

/** Translate string values inside preview data (chart labels, sample names) when the page is Vietnamese. */
export function localizeData<T>(value: T, lang: Lang): T {
  if (lang !== "vi") return value
  return walk(value) as T
}

function walk(value: unknown): unknown {
  if (typeof value === "string") return sampleText(value)
  if (typeof value !== "object" || value == null) return value
  if (Array.isArray(value)) return value.map(walk)
  // A sample element with plain text inside, such as the small Button of a Checklist task, gets its text translated.
  if ("$$typeof" in value) {
    const element = value as unknown as ReactElement<{ children?: unknown }>
    return typeof element.props?.children === "string" ? cloneElement(element, {}, sampleText(element.props.children)) : value
  }
  const proto = Object.getPrototypeOf(value)
  if (proto !== Object.prototype && proto !== null) return value
  const out: Record<string, unknown> = {}
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) out[key] = walk(child)
  return out
}

/** Translate text-control defaults. Select values and switches stay the coded value. */
export function localizeValues(
  values: Record<string, string | boolean>,
  controls: { name: string; kind: string }[],
  lang: Lang
): Record<string, string | boolean> {
  if (lang !== "vi") return values
  const text = new Set(controls.filter((control) => control.kind === "text").map((control) => control.name))
  const out = { ...values }
  for (const name of text) {
    const value = out[name]
    if (typeof value === "string") out[name] = sampleText(value)
  }
  return out
}

// The Required and Optional notes are text inside the components, so a Vietnamese page passes their translations.
const REQUIRED_TEXT = "Bắt buộc"
const OPTIONAL_TEXT = "Không bắt buộc"
const REQUIRED_TAGS = new Set(["Label", "Checkbox", "Switch"])
const OPTIONAL_TAGS = new Set(["Label", "FieldLabel"])

// A Toaster's region name and close buttons are words inside the component too (Notifications, Dismiss).
const TOASTER_LABELS = { region: "Thông báo", dismiss: "Đóng thông báo" }
const TOASTER_LABELS_CODE = `labels={{ ${Object.entries(TOASTER_LABELS).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join(", ")} }}`

function noteProps(name: string, props: Record<string, AttrValue>, inRequiredField: boolean): Record<string, AttrValue> {
  const out = { ...props }
  if (name === "Toaster" && out.labels === undefined) out.labels = { ...TOASTER_LABELS }
  if (((REQUIRED_TAGS.has(name) && props.required) || (name === "FieldLabel" && inRequiredField)) && out.requiredText === undefined) out.requiredText = REQUIRED_TEXT
  if (OPTIONAL_TAGS.has(name) && props.optional && out.optionalText === undefined) out.optionalText = OPTIONAL_TEXT
  return out
}

export function localizeJsx(nodes: JsxNode[], lang: Lang): JsxNode[] {
  if (lang !== "vi") return nodes
  return nodes.map((node) => localizeNode(node, false))
}

function localizeNode(node: JsxNode, inRequiredField: boolean): JsxNode {
  if (node.type === "text") return { type: "text", value: sampleText(node.value) }
  const required = inRequiredField || (node.name === "Field" && Boolean(node.props.required))
  const props: Record<string, AttrValue> = {}
  for (const [key, value] of Object.entries(noteProps(node.name, node.props, required))) props[key] = localizeAttr(key, value)
  return { type: "element", name: node.name, props, children: node.children.map((child) => localizeNode(child, required)) }
}

const TEXT_ARRAY_ATTRS = new Set(["thumbLabels"])

function localizeAttr(key: string, value: AttrValue): AttrValue {
  if (typeof value === "string" && TEXT_ATTRS.has(key)) return sampleText(value)
  if (Array.isArray(value) && TEXT_ARRAY_ATTRS.has(key)) return value.map((item) => (typeof item === "string" ? sampleText(item) : item))
  if (typeof value === "object" && value && "type" in value && (value as JsxElement).type === "element") return localizeNode(value as JsxElement, false)
  if (typeof value === "object" && value && !Array.isArray(value) && !("ref" in value) && !("type" in value)) {
    const out: Record<string, string | number | boolean> = {}
    for (const [childKey, child] of Object.entries(value)) {
      out[childKey] = typeof child === "string" && (childKey === "label" || TEXT_ATTRS.has(childKey)) ? sampleText(child) : child
    }
    return out
  }
  return value
}

// Adds the Vietnamese notes to the tags that show one: Label, Checkbox and Switch with required, FieldLabel in a
// required Field, Label and FieldLabel with optional. A tag that already passes its own text is left alone.
function localizeNotes(code: string): string {
  const requiredField = /<Field\b[^>]*\srequired\b/.test(code)
  return code.replace(/<(Label|FieldLabel|Checkbox|Switch)\b([^>]*?)(\s*\/?>)/g, (tag, name: string, attrs: string, end: string) => {
    let extra = ""
    const has = (attr: string) => new RegExp(`\\s${attr}\\b`).test(attrs)
    if (!has("requiredText") && ((REQUIRED_TAGS.has(name) && has("required")) || (name === "FieldLabel" && requiredField))) extra += ` requiredText="${REQUIRED_TEXT}"`
    if (!has("optionalText") && OPTIONAL_TAGS.has(name) && has("optional")) extra += ` optionalText="${OPTIONAL_TEXT}"`
    return extra ? `<${name}${attrs}${extra}${end}` : tag
  })
}

// Gives every Toaster without its own labels the Vietnamese ones.
function localizeToasters(code: string): string {
  return code.replace(/<Toaster\b([^>]*?)(\s*\/?>)/g, (tag, attrs: string, end: string) =>
    /\slabels\b/.test(attrs) ? tag : `<Toaster${attrs} ${TOASTER_LABELS_CODE}${end}`
  )
}

/** Replace quoted sample strings and text nodes in example code, leaving the rest of the source as it is. */
export function localizeCode(code: string, lang: Lang): string {
  if (lang !== "vi") return code
  const quoted = localizeToasters(localizeNotes(code)).replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g, (literal) => {
    const quote = literal[0]
    const inner = literal.slice(1, -1)
    const next = sampleText(inner)
    return next === inner ? literal : quote + next + quote
  })
  return quoted.replace(/>([^<{][^<]*)</g, (full, text: string) => {
    const leading = text.match(/^\s*/)?.[0] ?? ""
    const trailing = text.match(/\s*$/)?.[0] ?? ""
    const core = text.trim()
    if (!core) return full
    const next = sampleText(core)
    return next === core ? full : `>${leading}${next}${trailing}<`
  })
}
