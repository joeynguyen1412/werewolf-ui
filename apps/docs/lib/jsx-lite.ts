// A tiny JSX subset, so a preview and the code shown under it are one string: no eval, no compiler.
// Supported: elements, self-closing tags, string / number / boolean / identifier attributes (a field of one too, as in
// alt={user.name}), arrays of strings and numbers (defaultValue={[20, 80]}), element attributes
// (leadingIcon={<Icon />}), bare boolean attributes, and text children. Whitespace follows the JSX rules.
import * as React from "react"

export type JsxElement = { type: "element"; name: string; props: Record<string, AttrValue>; children: JsxNode[] }
export type JsxNode = JsxElement | { type: "text"; value: string }
export type AttrValue = string | number | boolean | (string | number)[] | { ref: string } | JsxElement

const isRef = (v: AttrValue): v is { ref: string } => typeof v === "object" && !Array.isArray(v) && "ref" in v
const isElement = (v: AttrValue): v is JsxElement => typeof v === "object" && !Array.isArray(v) && "type" in v

export const el = (name: string, props: Record<string, AttrValue | undefined> = {}, ...children: (JsxNode | string | false | null | undefined)[]): JsxElement => ({
  type: "element",
  name,
  props: Object.fromEntries(Object.entries(props).filter(([, v]) => v !== undefined)) as Record<string, AttrValue>,
  children: children.filter((c): c is JsxNode | string => !!c).map((c) => (typeof c === "string" ? { type: "text", value: c } : c)),
})

// JSX text: drop lines that are only whitespace, trim around line breaks, join lines with a space.
function jsxText(raw: string): string {
  const lines = raw.split(/\r\n|\n|\r/)
  if (lines.length === 1) return raw
  return lines
    .map((line, i) => {
      let l = line.replace(/\t/g, " ")
      if (i > 0) l = l.replace(/^ +/, "")
      if (i < lines.length - 1) l = l.replace(/ +$/, "")
      return l
    })
    .filter(Boolean)
    .join(" ")
}

export function parseJsx(source: string): JsxNode[] {
  let i = 0
  const fail = (msg: string): never => {
    throw new Error(`${msg} at ${i}: ${JSON.stringify(source.slice(i, i + 20))}`)
  }
  const ws = () => {
    while (i < source.length && /\s/.test(source[i])) i++
  }
  const name = () => {
    const m = /^[A-Za-z][\w.-]*/.exec(source.slice(i))
    if (!m) fail("expected a name")
    i += m![0].length
    return m![0]
  }

  function attrValue(): AttrValue {
    if (source[i] === '"' || source[i] === "'") {
      const q = source[i++]
      const end = source.indexOf(q, i)
      if (end < 0) fail("unterminated string")
      const v = source.slice(i, end)
      i = end + 1
      return v
    }
    if (source[i] !== "{") fail("expected a value")
    // An element as the value: leadingIcon={<MagnifyingGlassIcon size={16} weight="regular" />}
    i++
    ws()
    if (source[i] === "<") {
      const node = element()
      ws()
      if (source[i++] !== "}") fail("expected } after the element")
      return node
    }
    i--
    const end = source.indexOf("}", i)
    if (end < 0) fail("unterminated expression")
    const expr = source.slice(i + 1, end).trim()
    i = end + 1
    if (expr === "true") return true
    if (expr === "false") return false
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr)
    const str = /^(["'])(.*)\1$/.exec(expr)
    if (str) return str[2]
    const list = /^\[(.*)\]$/.exec(expr)
    if (list) {
      const items = list[1].trim() ? list[1].split(",").map((item) => item.trim()) : []
      return items.map((item) => {
        if (/^-?\d+(\.\d+)?$/.test(item)) return Number(item)
        const quoted = /^(["'])(.*)\1$/.exec(item)
        return quoted ? quoted[2] : fail(`unsupported array item ${item}`)
      })
    }
    if (/^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/.test(expr)) return { ref: expr }
    return fail(`unsupported expression {${expr}}`)
  }

  function element(): JsxElement {
    i++ // <
    const tag = name()
    const props: Record<string, AttrValue> = {}
    for (;;) {
      ws()
      if (source.startsWith("/>", i)) {
        i += 2
        return { type: "element", name: tag, props, children: [] }
      }
      if (source[i] === ">") {
        i++
        break
      }
      const key = name()
      ws()
      if (source[i] === "=") {
        i++
        ws()
        props[key] = attrValue()
      } else props[key] = true
    }
    const children = nodes(tag)
    return { type: "element", name: tag, props, children }
  }

  function nodes(closing?: string): JsxNode[] {
    const out: JsxNode[] = []
    while (i < source.length) {
      if (source.startsWith("</", i)) {
        if (!closing) fail("unexpected closing tag")
        i += 2
        const tag = name()
        if (tag !== closing) fail(`expected </${closing}>, got </${tag}>`)
        ws()
        if (source[i++] !== ">") fail("expected >")
        return out
      }
      if (source[i] === "<") {
        out.push(element())
        continue
      }
      if (source[i] === "{") fail("expressions are not supported as children")
      let end = i
      while (end < source.length && source[end] !== "<" && source[end] !== "{") end++
      const text = jsxText(source.slice(i, end))
      if (text) out.push({ type: "text", value: text })
      i = end
    }
    if (closing) fail(`missing </${closing}>`)
    return out
  }

  return nodes()
}

const attr = (key: string, v: AttrValue): string =>
  v === true
    ? key
    : typeof v === "string"
      ? `${key}=${JSON.stringify(v)}`
      : typeof v === "number"
        ? `${key}={${v}}`
        : Array.isArray(v)
          ? `${key}={[${v.map((item) => (typeof item === "string" ? JSON.stringify(item) : item)).join(", ")}]}`
          : typeof v === "object"
            ? `${key}={${isRef(v) ? v.ref : printJsx([v])}}`
            : `${key}={false}`

/** Text-only elements stay on one line, so printed examples read the way people write JSX by hand. */
export function printJsx(nodes: JsxNode[], depth = 0): string {
  const pad = "  ".repeat(depth)
  return nodes
    .map((n) => {
      if (n.type === "text") return pad + n.value
      const open = [n.name, ...Object.entries(n.props).map(([k, v]) => attr(k, v))].join(" ")
      if (!n.children.length) return `${pad}<${open} />`
      if (n.children.every((c) => c.type === "text")) return `${pad}<${open}>${n.children.map((c) => (c as { value: string }).value).join(" ")}</${n.name}>`
      return `${pad}<${open}>\n${printJsx(n.children, depth + 1)}\n${pad}</${n.name}>`
    })
    .join("\n")
}

// Plain HTML tags an example may use. Anything capitalized must be in the scope.
const INTRINSIC = new Set(["a", "span", "div", "p", "label", "strong", "em", "code"])

export type Scope = { components: Record<string, React.ElementType>; values?: Record<string, unknown> }

export function renderJsx(nodes: JsxNode[], scope: Scope): React.ReactNode[] {
  return nodes.map((n, index) => {
    if (n.type === "text") return n.value
    const type = scope.components[n.name] ?? (INTRINSIC.has(n.name) ? n.name : undefined)
    if (!type) throw new Error(`<${n.name}> is not in the example scope`)
    const props: Record<string, unknown> = { key: index }
    for (const [k, v] of Object.entries(n.props)) {
      if (typeof v !== "object" || Array.isArray(v)) props[k] = v
      else if (isElement(v)) props[k] = renderJsx([v], scope)[0]
      else {
        // A ref is a name from the scope ({open}) or a field of one ({user.name}).
        const [root, ...path] = v.ref.split(".")
        if (!scope.values || !(root in scope.values)) throw new Error(`{${v.ref}} is not in the example scope`)
        props[k] = path.reduce<unknown>((obj, key) => (obj as Record<string, unknown> | undefined)?.[key], scope.values[root])
      }
    }
    return React.createElement(type, props, ...renderJsx(n.children, scope))
  })
}

/** Every element name used, depth first, without duplicates. Includes elements passed as attributes. */
export function namesIn(nodes: JsxNode[]): string[] {
  const seen = new Set<string>()
  const walk = (ns: JsxNode[]) =>
    ns.forEach((n) => {
      if (n.type !== "element") return
      seen.add(n.name)
      walk(Object.values(n.props).filter(isElement))
      walk(n.children)
    })
  walk(nodes)
  return [...seen]
}

/** Identifiers the nodes read from the scope ({open}, {setOpen}), including inside element attributes. */
export function refsIn(nodes: JsxNode[]): Set<string> {
  const refs = new Set<string>()
  const walk = (ns: JsxNode[]) =>
    ns.forEach((n) => {
      if (n.type !== "element") return
      for (const v of Object.values(n.props)) {
        if (isRef(v)) refs.add(v.ref)
        else if (isElement(v)) walk([v])
      }
      walk(n.children)
    })
  walk(nodes)
  return refs
}
