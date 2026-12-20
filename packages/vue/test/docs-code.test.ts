import * as React from "react"
import * as Vue from "vue"
import { compileTemplate } from "vue/compiler-sfc"
import { renderToString } from "vue/server-renderer"
import * as icons from "@tabler/icons-vue"
import { describe, expect, test } from "vitest"

import { SPECS } from "@/lib/specs"
import { controlsFor, defaultValues, previewTree, variantTrees, visualEnums } from "@/lib/previews"
import { parseJsx, renderJsx, type JsxNode } from "@/lib/jsx-lite"
import { responsiveExamples } from "@/lib/responsive-examples"
import { scopeComponents } from "@/lib/example-scope"
import { hasVue, vueCode } from "@/lib/vue-code"
import { chartSamples } from "@/lib/chart-samples"
import { reactHtml, shape, text, thumbGlide } from "./helpers/parity"

// Every part of every Vue folder, by its export name, as an app that installed them all would import them.
const folders = import.meta.glob<Record<string, unknown>>("../../../registry/werewolf/vue/ui/*/index.ts", { eager: true })
const vueParts = Object.fromEntries(
  Object.values(folders).flatMap((module) => Object.entries(module).filter(([name, value]) => /^[A-Z]/.test(name) && typeof value === "object" && value !== null && ("setup" in value || "render" in value || "__name" in value))),
)
const iconParts = Object.fromEntries(Object.entries(icons).filter(([name]) => /^Icon[A-Z]/.test(name)))

/**
 * The markup of the code a docs cell prints for Vue: its template compiled and rendered with the real components, and
 * the sample data its script declares.
 */
async function renderVue(code: string) {
  const template = /<template>\n([\s\S]*)\n<\/template>$/.exec(code)![1]
  const compiled = compileTemplate({ source: template, filename: "Example.vue", id: "example", compilerOptions: { mode: "function" } })
  expect(compiled.errors).toEqual([])
  const render = new Function("Vue", compiled.code)(Vue) as Vue.ComponentOptions["render"]
  const app = Vue.createSSRApp({ setup: () => chartSamples, render })
  for (const [name, component] of Object.entries({ ...vueParts, ...iconParts })) app.component(name, component as Vue.Component)
  return renderToString(app)
}

/** The trees a component page shows in cells: the preview, each variant group and each example. */
function cells(name: string): { label: string; tree: JsxNode[] }[] {
  const spec = SPECS[name]
  return [
    { label: "preview", tree: previewTree(spec, defaultValues(controlsFor(spec)), "en") },
    ...visualEnums(spec).map(([prop]) => ({ label: `variants of ${prop}`, tree: variantTrees(spec, prop, "en").flatMap((v) => v.tree) })),
    ...spec.examples.map((example) => ({ label: example.title, tree: responsiveExamples(parseJsx(example.code)) })),
  ]
}

const withVue = Object.values(SPECS).filter(hasVue).map((spec) => spec.name)
// What the primitives write on their own, which the component tests compare one by one. Here only the props and slots
// the printed code passes matter.
const IGNORE = /^(?:tabindex|dir|style|data-active|data-orientation|aria-orientation|aria-controls|data-disabled|aria-disabled|data-aria-hidden|aria-hidden|data-dismissable-layer|data-side|data-align|data-slider-impl)$/
// The React image is added in the browser once it loads; the Vue one is on the page from the start, hidden.
const slotsOf = (html: string) => shape(html, { ignore: IGNORE }).filter((part) => part.slot !== "avatar-image")
let printedCells = 0

describe("the Vue code on the docs pages", () => {
  test("every component with a Vue folder has one", () => {
    expect(withVue.length).toBeGreaterThan(40)
  })

  test.each(withVue)("%s: each cell's Vue code renders what its React code renders", async (name) => {
    for (const { label, tree } of cells(name)) {
      const code = vueCode(tree)
      if (!code) continue
      printedCells++
      const react = thumbGlide(reactHtml(React.createElement(React.Fragment, null, ...renderJsx(tree, { components: scopeComponents, values: chartSamples }))))
      const vue = await renderVue(code)
      expect(slotsOf(vue), `${label}\n${code}\nVue markup:\n${vue}\nReact markup:\n${react}`).toEqual(slotsOf(react))
      expect(text(vue), label).toBe(text(react))
    }
  })

  test("most cells print Vue code", () => {
    expect(printedCells).toBeGreaterThan(100)
  })
})
