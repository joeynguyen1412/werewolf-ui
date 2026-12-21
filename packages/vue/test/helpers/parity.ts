import type * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { createSSRApp, h, type Component } from "vue"
import { renderToString } from "vue/server-renderer"
import { expect } from "vitest"

// A scoped slot takes its props; never lets a slot function name the props it reads.
export type Slots = Record<string, (props: never) => unknown>

/** The markup a Vue component renders on the server, with the props and slots given. */
export async function vueHtml(component: Component, props: Record<string, unknown> = {}, slots: Slots = {}) {
  const app = createSSRApp({ render: () => h(component, props, slots) })
  return renderToString(app)
}

export const reactHtml = (node: React.ReactElement) => renderToStaticMarkup(node)

export function dom(html: string) {
  const host = document.createElement("div")
  host.innerHTML = html
  return host
}

// Attributes that both renderings must share. Ids and the attributes that point at them differ by design (each
// framework makes its own ids), so they are checked by what they point at, not by value.
const KEPT = /^(?:role|aria-(?!labelledby$|describedby$|controls$|owns$|activedescendant$)[\w-]+|data-(?!v-|allow-mismatch|grace-area-trigger|[a-z]+-collection-item$|[a-z]+-focus-guard$|[a-z]+-popper-[\w-]+$)[\w-]+|type|disabled|readonly|tabindex|href|dir)$/
const FALSE_DEFAULTS = new Set(["aria-required", "aria-invalid", "aria-disabled", "aria-readonly", "aria-busy"])
const POINTERS = ["aria-labelledby", "aria-describedby", "aria-controls"]

export type SlotShape = { slot: string; tag: string; classes: string[]; attrs: Record<string, string>; points: Record<string, string> }

/** Every element with a data-slot, in document order: its tag, its classes and the attributes in KEPT. */
// Ids React and Vue make up (useId) differ by design, so a pointer at an element with no data-slot compares by kind.
const GENERATED_ID = /^(?:_R_\w+_|«r\w+»|:r\w+:|v-\d+(?:-\d+)*)$/
// An id built from a generated one (chart_R_0_title, chartv-0title) keeps its own words around the generated part.
const GENERATED_PART = /_R_[a-zA-Z0-9]+_|«r\w+»|:r\w+:|v-\d+(?:-\d+)*/g

export function shape(html: string, options: { ignore?: RegExp } = {}): SlotShape[] {
  const host = dom(html)
  return [...host.querySelectorAll<HTMLElement>("[data-slot]")].map((el) => ({
    slot: el.dataset.slot!,
    tag: el.tagName.toLowerCase(),
    classes: [...el.classList].sort(),
    attrs: Object.fromEntries(
      [...el.attributes]
        .filter((a) => KEPT.test(a.name) && !options.ignore?.test(a.name))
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
          .map((id) => host.querySelector<HTMLElement>(`[id="${id}"]`)?.dataset.slot ?? `missing:${GENERATED_ID.test(id) ? "generated" : id.replace(GENERATED_PART, "ID")}`)
          .join(" "),
      ]),
    ),
  }))
}

/** The text a reader gets: style sheets a primitive puts on the page, and fallbacks for no JavaScript, are left out. */
export function text(html: string) {
  const host = dom(html)
  for (const node of host.querySelectorAll("style, noscript")) node.remove()
  return host.textContent!.replace(/\s+/g, " ").trim()
}

/** The Vue component draws the same data-slot elements, classes, ARIA and text as the React one. */
export async function expectParity(
  react: React.ReactElement,
  vue: Component,
  props: Record<string, unknown> = {},
  slots: Slots = {},
  options: { ignore?: RegExp } = {},
) {
  const a = reactHtml(react)
  const b = await vueHtml(vue, props, slots)
  expect(shape(b, options), `Vue markup:\n${b}\nReact markup:\n${a}`).toEqual(shape(a, options))
  expect(text(b)).toBe(text(a))
  return { react: a, vue: b }
}

/**
 * The same check in the browser, for parts the server never renders (an open Dialog lives in a portal on the body).
 * Both are mounted into the document in turn and the whole body is compared, after normalize when one is given.
 */
export async function expectClientParity(
  react: React.ReactElement,
  vue: Component,
  props: Record<string, unknown> = {},
  slots: Slots = {},
  options: { ignore?: RegExp; normalize?: (html: string) => string } = {},
) {
  const { act } = await import("react")
  const { createRoot } = await import("react-dom/client")
  const { mount } = await import("@vue/test-utils")
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  await act(async () => root.render(react))
  const a = (options.normalize ?? String)(document.body.innerHTML)
  await act(async () => root.unmount())
  host.remove()
  document.body.innerHTML = ""

  const wrapper = mount(vue, { props, slots, attachTo: document.body })
  // A portal can fill in a few ticks later on a slow machine: wait, up to a second, until as many parts are there.
  const parts = shape(a, options).length
  for (let waited = 0; waited < 1000; waited += 10) {
    await new Promise((resolve) => setTimeout(resolve, 10))
    if (shape(document.body.innerHTML, options).length >= parts) break
  }
  const b = (options.normalize ?? String)(document.body.innerHTML)
  wrapper.unmount()
  document.body.innerHTML = ""
  expect(shape(b, options), `Vue markup:\n${b}\nReact markup:\n${a}`).toEqual(shape(a, options))
  expect(text(b)).toBe(text(a))
  return { react: a, vue: b }
}

/**
 * The Vue Slider places the thumb itself, with no wrapper, so the glide that React puts on the wrapper goes on the
 * thumb (the same transition, written for that structure). This writes React's classes the Vue way.
 */
export const thumbGlide = (html: string) =>
  html
    // React's server markup writes the > as &gt;, the browser's as >.
    .replace(/\[&amp;(?:>|&gt;)span:has\((?:>|&gt;)\[role=slider\]\)\]/g, "[&amp;>span:has(>[role=slider])]")
    .replaceAll("[&amp;>span:has(>[role=slider])]:motion-safe:transition-[left,right,bottom]", "[&amp;>[role=slider]]:motion-safe:transition-[left,right,bottom,color,background-color,border-color,box-shadow,scale,--werewolf-overlay]")
    .replaceAll("[&amp;>span:has(>[role=slider])]:motion-safe:transition-[left]", "[&amp;>[role=slider]]:motion-safe:transition-[left,color,box-shadow]")
    .replaceAll("[&amp;>span:has(>[role=slider])]", "[&amp;>[role=slider]]")
