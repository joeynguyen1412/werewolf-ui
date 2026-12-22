import fs from "node:fs"
import path from "node:path"
import { createHash } from "node:crypto"
import type * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { flushSync, mount, unmount, type Component } from "svelte"
import { expect } from "vitest"

const generated = path.resolve(import.meta.dirname, "../.generated")

/** The import line for parts of a Svelte registry component, as an app writes it. */
export const ui = (name: string, ...parts: string[]) => `import { ${parts.join(", ")} } from "@/registry/werewolf/svelte/ui/${name}"`

/** A Svelte component from its source: the imports and script lines, then the markup. Tests read like app code. */
export function sv(imports: string | string[], markup: string, script = "") {
  return `<script lang="ts">\n${[imports].flat().join("\n")}\n${script}\n</script>\n\n${markup}\n`
}

/**
 * Compiles a Svelte source the way the app would: written to test/.generated under its hash and imported, so the
 * Svelte plugin compiles it with the registry components it imports.
 */
export async function svelteComponent(source: string): Promise<Component<Record<string, unknown>>> {
  fs.mkdirSync(generated, { recursive: true })
  const file = path.join(generated, `${createHash("sha1").update(source).digest("hex").slice(0, 16)}.svelte`)
  if (!fs.existsSync(file)) fs.writeFileSync(file, source)
  return (await import(/* @vite-ignore */ file)).default
}

/** Mounts a Svelte source into a host element on the page and returns it with a way to take it down. */
export async function mountSvelte(source: string, props: Record<string, unknown> = {}, target?: HTMLElement) {
  const component = await svelteComponent(source)
  const host = target ?? document.body.appendChild(document.createElement("div"))
  const instance = mount(component, { target: host, props })
  flushSync()
  return {
    host,
    instance,
    destroy() {
      unmount(instance)
      if (!target) host.remove()
    },
  }
}

/** The markup a Svelte source renders in the browser, with Svelte's anchor comments left out. */
export async function svelteHtml(source: string, props: Record<string, unknown> = {}) {
  const { host, destroy } = await mountSvelte(source, props)
  const html = host.innerHTML.replace(/<!--[\s\S]*?-->/g, "")
  destroy()
  return html
}

export const reactHtml = (node: React.ReactElement) => renderToStaticMarkup(node)

export function dom(html: string) {
  const host = document.createElement("div")
  host.innerHTML = html
  return host
}

// Attributes that both renderings must share. Ids and the attributes that point at them differ by design (each
// framework makes its own ids), so they are checked by what they point at, not by value.
const KEPT = /^(?:role|aria-(?!labelledby$|describedby$|controls$|owns$|activedescendant$)[\w-]+|data-(?!allow-mismatch|grace-area-trigger|[a-z-]+-collection-item$|[a-z]+-focus-guard$|[a-z]+-popper-[\w-]+$|bits-[\w-]+$)[\w-]+|type|disabled|readonly|tabindex|href|dir)$/
// The headless primitives mark their parts with an empty attribute named for the part (data-tooltip-trigger,
// data-dialog-content) and add a few of their own (data-delay-duration). They are hooks for the primitive, not state.
const PRIMITIVE_MARK = /^data-[a-z-]+-(?:trigger|content|root|item|viewport|indicator|thumb|range|track|overlay|close|title|description|label|group|group-heading|separator|list|input|arrow|header|footer|cell|grid|grid-body|grid-head|grid-row|head-cell|heading|next-button|prev-button|anchor|wrapper|sub-trigger|sub-content|checkbox-item|radio-item|radio-group|handle|pane|segment|scrollbar|corner|link|menu|panel|image|fallback|hidden-input|value|icon|portal|action|cancel)$/
const PRIMITIVE_ATTRS = new Set(["data-delay-duration", "data-roving-group"])
const FALSE_DEFAULTS = new Set(["aria-required", "aria-invalid", "aria-disabled", "aria-readonly", "aria-busy"])
const POINTERS = ["aria-labelledby", "aria-describedby", "aria-controls"]

export type SlotShape = { slot: string; tag: string; classes: string[]; attrs: Record<string, string>; points: Record<string, string> }

// Ids React and Svelte make up differ by design, so a pointer at an element with no data-slot compares by kind.
// Svelte's $props.id() is c1, c2 in the browser; React's primitive puts a word and a dash before its own (_R_0_).
const GENERATED_ID = /^(?:_R_\w+_|«r\w+»|:r\w+:|bits-[\w-]+|[cs]\d+|werewolf-\w+-\d+)$/
const GENERATED_PART = /^[a-z]+-(?=_R_)|_R_[a-zA-Z0-9]+_|«r\w+»|:r\w+:|bits-[\w-]+|^[cs]\d+(?=-)|werewolf-\w+-\d+/g

/** Every element with a data-slot, in document order: its tag, its classes and the attributes in KEPT. */
export function shape(html: string, options: { ignore?: RegExp } = {}): SlotShape[] {
  const host = dom(html)
  return [...host.querySelectorAll<HTMLElement>("[data-slot]")].map((el) => ({
    slot: el.dataset.slot!,
    tag: el.tagName.toLowerCase(),
    classes: [...el.classList].sort(),
    attrs: Object.fromEntries(
      [...el.attributes]
        .filter((a) => KEPT.test(a.name) && !options.ignore?.test(a.name))
        .filter((a) => !(PRIMITIVE_MARK.test(a.name) && a.value === "") && !PRIMITIVE_ATTRS.has(a.name))
        // A primitive puts tabindex="0" on a button, which takes focus anyway.
        .filter((a) => !(a.name === "tabindex" && a.value === "0" && el.tagName === "BUTTON"))
        // "false" is the default of these states, so writing it out means the same as leaving it out.
        .filter((a) => !(FALSE_DEFAULTS.has(a.name) && a.value === "false"))
        // aria-disabled next to the native disabled attribute repeats it.
        .filter((a) => !(a.name === "aria-disabled" && a.value === "true" && el.hasAttribute("disabled")))
        // data-disabled is a flag that styles match by presence, so "true" and "" mean the same.
        .map((a) => [a.name, a.name === "data-disabled" && a.value === "true" ? "" : a.value] as const)
        .sort(([a], [b]) => a.localeCompare(b)),
    ),
    // An id reference is kept as the data-slot of the element it names.
    points: Object.fromEntries(
      POINTERS.filter((name) => el.hasAttribute(name) && !options.ignore?.test(name)).map((name) => [
        name,
        el
          .getAttribute(name)!
          .split(/\s+/)
          .map((id) => host.querySelector<HTMLElement>(`[id="${id}"]`)?.dataset.slot ?? `missing:${GENERATED_ID.test(id) ? "generated" : id.replace(GENERATED_PART, (part) => (/^[a-z]+-$/.test(part) ? "" : "ID"))}`)
          .join(" "),
      ]),
    ),
  }))
}

/**
 * The text a reader gets: style sheets a primitive puts on the page, and fallbacks for no JavaScript, are left out.
 * Whitespace is left out too: Svelte keeps one space where tags sit on separate lines, where JSX drops it, and inside the
 * flex and block boxes the components lay out, that space draws nothing.
 */
export function text(html: string) {
  const host = dom(html)
  for (const node of host.querySelectorAll("style, noscript")) node.remove()
  // A textarea's value is not its text: React writes a default value as content, Svelte sets the property.
  for (const node of host.querySelectorAll("textarea")) node.textContent = ""
  return host.textContent!.replace(/\s+/g, "")
}

/** The Svelte source draws the same data-slot elements, classes, ARIA and text as the React element. */
export async function expectParity(react: React.ReactElement, source: string, options: { ignore?: RegExp; props?: Record<string, unknown> } = {}) {
  const a = reactHtml(react)
  const b = await svelteHtml(source, options.props)
  expect(shape(b, options), `Svelte markup:\n${b}\nReact markup:\n${a}`).toEqual(shape(a, options))
  expect(text(b)).toBe(text(a))
  return { react: a, svelte: b }
}

/**
 * The same check with both mounted in the browser, for parts the server never renders (an open Dialog lives in a
 * portal on the body). Both are mounted into the document in turn and the whole body is compared.
 */
export async function expectClientParity(
  react: React.ReactElement,
  source: string,
  options: { ignore?: RegExp; normalize?: (html: string) => string; props?: Record<string, unknown> } = {},
) {
  const { act } = await import("react")
  const { createRoot } = await import("react-dom/client")
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  await act(async () => root.render(react))
  const a = (options.normalize ?? String)(document.body.innerHTML)
  await act(async () => root.unmount())
  host.remove()
  document.body.innerHTML = ""

  const mounted = await mountSvelte(source, options.props)
  // A portal can fill in a few ticks later on a slow machine: wait, up to a second, until as many parts are there.
  const parts = shape(a, options).length
  for (let waited = 0; waited < 1000; waited += 10) {
    await new Promise((resolve) => setTimeout(resolve, 10))
    if (shape(document.body.innerHTML, options).length >= parts) break
  }
  const b = (options.normalize ?? String)(document.body.innerHTML.replace(/<!--[\s\S]*?-->/g, ""))
  mounted.destroy()
  document.body.innerHTML = ""
  expect(shape(b, options), `Svelte markup:\n${b}\nReact markup:\n${a}`).toEqual(shape(a, options))
  expect(text(b)).toBe(text(a))
  return { react: a, svelte: b }
}
