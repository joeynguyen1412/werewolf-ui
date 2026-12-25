import * as React from "react"
import { describe, expect, test } from "vitest"

import { SPECS } from "@/lib/specs"
import { angularCode } from "@/lib/angular-code"
import { controlsFor, defaultValues, previewTree, variantTrees, visualEnums } from "@/lib/previews"
import { el, parseJsx, renderJsx, type JsxNode } from "@/lib/jsx-lite"
import { responsiveExamples } from "@/lib/responsive-examples"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import angularParts from "@/registry/werewolf/angular/parts.json"
import { shape, text } from "./helpers/parity"
import { componentOf, pageOf } from "./helpers/run"

// jsdom has no ResizeObserver; React's Slider measures its thumb with one.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

/** The trees a component page shows in cells: the preview, each variant group and each example. */
function cells(name: string): { label: string; tree: JsxNode[] }[] {
  const spec = SPECS[name]
  return [
    { label: "preview", tree: previewTree(spec, defaultValues(controlsFor(spec)), "en") },
    ...visualEnums(spec).map(([prop]) => ({ label: `variants of ${prop}`, tree: variantTrees(spec, prop, "en").flatMap((v) => v.tree) })),
    ...spec.examples.map((example) => ({ label: example.title, tree: responsiveExamples(parseJsx(example.code)) })),
  ]
}

/** What the React code renders once mounted in the page, portals included. */
async function reactPage(tree: JsxNode[]): Promise<string> {
  const { act } = await import("react")
  const { createRoot } = await import("react-dom/client")
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  const host = document.body.appendChild(document.createElement("div"))
  const root = createRoot(host)
  await act(async () => root.render(React.createElement(React.Fragment, null, ...renderJsx(tree, { components: scopeComponents, values: exampleHandlers }))))
  const html = document.body.innerHTML
  await act(async () => root.unmount())
  document.body.innerHTML = ""
  return html
}

const withAngular = Object.keys(SPECS).filter((name) => name in angularParts)
// What the primitives write on their own, which the component tests compare one by one. Here only the props and
// templates the printed code passes matter. data-ready comes two frames after Slider draws, so a slow run reads it on one
// side only.
const IGNORE = /^(?:tabindex|dir|style|data-active|data-orientation|aria-orientation|aria-controls|data-disabled|aria-disabled|data-aria-hidden|aria-hidden|data-dismissable-layer|data-side|data-align|data-state|data-initial|data-ready|aria-autocomplete|aria-haspopup|aria-labelledby|aria-describedby)$/
// The point React opens a ContextMenu from is an empty span on the page; Angular opens it from the point itself.
const slotsOf = (html: string) => shape(html, { ignore: IGNORE }).filter((part) => part.slot !== "context-menu-anchor")

describe("the Angular code on the docs pages", () => {
  test.each(withAngular)("%s: each cell's Angular code renders what its React code renders", async (name) => {
    for (const { label, tree } of cells(name)) {
      const code = angularCode(tree)
      // A cell that shows a component with no Angular version yet keeps its React code.
      if (!code) continue
      const react = await reactPage(tree)
      const angular = await pageOf(await componentOf(code, exampleHandlers))
      expect(slotsOf(angular), `${label}\n${code}\nAngular markup:\n${angular}\nReact markup:\n${react}`).toEqual(slotsOf(react))
      expect(text(angular), `${label}\n${code}`).toBe(text(react))
    }
  })

  test("a class with & in it stays as written, because Tailwind reads the source as text", () => {
    expect(angularCode([el("Table", { className: "[&_th]:px-sm" })])).toContain('class="[&_th]:px-sm"')
  })
})
