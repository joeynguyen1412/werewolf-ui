import type * as React from "react"
import { Component, type Type } from "@angular/core"
import { TestBed, type ComponentFixture } from "@angular/core/testing"
import { renderToStaticMarkup } from "react-dom/server"
import { expect } from "vitest"

/** An Angular template with what it imports and the fields it reads, as the component of an app that shows it. */
export type Source = { imports: readonly unknown[]; template: string; fields: Record<string, unknown> }

/** Tests read like app code: `ng([Button], '<button wwButton>Save</button>')`. */
export const ng = (imports: readonly unknown[], template: string, fields: Record<string, unknown> = {}): Source => ({ imports, template, fields })

/** Shows a source on the page and draws it once. */
export function mount<Fields = Record<string, never>>(source: Source): ComponentFixture<Fields> {
  class Host {
    constructor() {
      Object.assign(this, source.fields)
    }
  }
  const type = Component({ selector: "test-host", template: source.template, imports: [...source.imports] as Type<unknown>[] })(Host) as Type<Fields>
  const fixture = TestBed.createComponent(type)
  document.body.append(fixture.nativeElement)
  fixture.detectChanges()
  return fixture
}

const plain = (html: string) => html.replace(/<!--[\s\S]*?-->/g, "")

/** The markup a source draws in the browser, with Angular's anchor comments left out. */
export async function angularHtml(source: Source) {
  const fixture = mount(source)
  await fixture.whenStable()
  const html = plain(fixture.nativeElement.innerHTML)
  fixture.destroy()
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
// A List row rounds its corners by where it stands, which Angular works out in script: every row is in a <ww-list-item> of
// its own, so to CSS each is the first child. For the same reason a child selector ([&>[data-slot=avatar]]) looks deeper.
const BY_PLACE = /^(?:(?:first|last):)?rounded-[tb]-\[calc\(var\(--radius-container\)-1px\)\]$/
// The bar over a TableSelection and the rows of a FileUpload sit in tags of their own too, so the component picks the side.
const BAR_BY_PLACE = /^(?:not-)?first:(?=\*:p[bt]-(?:md|xs)$|-m[bt]-md$)/
const BAR_SIDE = /^(?:\*:p[bt]-(?:md|xs)|-m[bt]-md)$/
// Field reaches the control and its texts through the tags of components, which take no box.
const THROUGH_TAGS = /^\[&.*\[style\*=contents\]/
const NATIVE_CONTROL = /^(?:BUTTON|INPUT|TEXTAREA|SELECT|FIELDSET|OPTION|OL|A|SOURCE)$/
const POINTERS = ["aria-labelledby", "aria-describedby", "aria-controls"]

export type SlotShape = { slot: string; tag: string; classes: string[]; attrs: Record<string, string>; points: Record<string, string> }

// Ids React and Angular make up differ by design, so a pointer at an element with no data-slot compares by kind.
// React's primitive puts a word and a dash before its own (_R_0_).
const GENERATED_ID = /^(?:_R_\w+_|«r\w+»|:r\w+:|ww-[a-z-]+-\d+)$/
const GENERATED_PART = /^[a-z]+-(?=_R_)|_R_[a-zA-Z0-9]+_|«r\w+»|:r\w+:|ww-[a-z-]+-\d+/g

/** Every element with a data-slot, in document order: its tag, its classes and the attributes in KEPT. */
export function shape(html: string, options: { ignore?: RegExp } = {}): SlotShape[] {
  const host = dom(html)
  return [...host.querySelectorAll<HTMLElement>("[data-slot]")].map((el) => ({
    slot: el.dataset.slot!,
    tag: el.tagName.toLowerCase(),
    classes: [...el.classList].filter((name) => !BY_PLACE.test(name) && !THROUGH_TAGS.test(name) && !BAR_BY_PLACE.test(name) && !BAR_SIDE.test(name)).map((name) => name.replace(/^\[&>\[/, "[&_[").replace(/^\*:\*:/, "*:")).sort(),
    attrs: Object.fromEntries(
      [...el.attributes]
        .filter((a) => KEPT.test(a.name) && !options.ignore?.test(a.name))
        .filter((a) => !(PRIMITIVE_MARK.test(a.name) && a.value === "") && !PRIMITIVE_ATTRS.has(a.name))
        // An input written as an attribute stays on a native tag (<div wwAccordion type="multiple">), where it means nothing.
        .filter((a) => !((a.name === "type" || a.name === "disabled") && !NATIVE_CONTROL.test(el.tagName)))
        // A primitive puts tabindex="0" on a button, which takes focus anyway.
        .filter((a) => !(a.name === "tabindex" && a.value === "0" && el.tagName === "BUTTON"))
        // "false" is the default of these states, so writing it out means the same as leaving it out.
        .filter((a) => !(FALSE_DEFAULTS.has(a.name) && a.value === "false"))
        // aria-disabled next to the native disabled attribute repeats it.
        .filter((a) => !(a.name === "aria-disabled" && a.value === "true" && el.hasAttribute("disabled") && NATIVE_CONTROL.test(el.tagName)))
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
          .map((id) => host.querySelector<HTMLElement>(`[id="${id}"]`)?.dataset.slot ?? `missing:${GENERATED_ID.test(id) ? "generated" : id.replace(GENERATED_PART, (part) => (/^[a-z]+-$/.test(part) ? "" : "ID")).replace("chartID", "ID")}`)
          .join(" "),
      ]),
    ),
  }))
}

/**
 * The text a reader gets: style sheets a primitive puts on the page, and fallbacks for no JavaScript, are left out.
 * Whitespace is left out too: Angular keeps one space where tags sit on separate lines, where JSX drops it, and inside the
 * flex and block boxes the components lay out, that space draws nothing.
 */
export function text(html: string) {
  const host = dom(html)
  for (const node of host.querySelectorAll("style, noscript")) node.remove()
  // A textarea's value is not its text: React writes a default value as content, Angular sets the property.
  for (const node of host.querySelectorAll("textarea")) node.textContent = ""
  return host.textContent!.replace(/\s+/g, "")
}

/** The source draws the same data-slot elements, classes, ARIA and text as the React element. */
export async function expectParity(react: React.ReactElement, source: Source, options: { ignore?: RegExp } = {}) {
  const a = reactHtml(react)
  const b = await angularHtml(source)
  expect(shape(b, options), `${source.template}\n\nAngular markup:\n${b}\nReact markup:\n${a}`).toEqual(shape(a, options))
  expect(text(b)).toBe(text(a))
  return { react: a, angular: b }
}

/**
 * The same check with both mounted in the browser, for parts the server never renders (an open Dialog lives at the end of
 * the page). Both are mounted into the document in turn and the whole body is compared.
 */
export async function expectClientParity(react: React.ReactElement, source: Source, options: { ignore?: RegExp; normalize?: (html: string) => string } = {}) {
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

  const fixture = mount(source)
  // A layer is placed a few ticks after it opens: wait, up to a second, until as many parts are there.
  const parts = shape(a, options).length
  for (let waited = 0; waited < 1000; waited += 10) {
    await new Promise((resolve) => setTimeout(resolve, 10))
    if (shape(document.body.innerHTML, options).length >= parts) break
  }
  const b = (options.normalize ?? String)(plain(document.body.innerHTML))
  fixture.destroy()
  document.body.innerHTML = ""
  expect(shape(b, options), `${source.template}\n\nAngular markup:\n${b}\nReact markup:\n${a}`).toEqual(shape(a, options))
  expect(text(b)).toBe(text(a))
  return { react: a, angular: b }
}
