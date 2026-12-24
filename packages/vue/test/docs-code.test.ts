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
import { transformWithOxc } from "vite"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { hasVue } from "@/lib/framework-support"
import { vueCode } from "@/lib/vue-code"
import * as emojiData from "@/registry/werewolf/lib/emoji-data"
import { reactHtml, shape, text, thumbGlide } from "./helpers/parity"

// Every part of every Vue folder, by its export name, as an app that installed them all would import them.
const folders = import.meta.glob<Record<string, unknown>>("../../../registry/werewolf/vue/ui/*/index.ts", { eager: true })
const vueParts = Object.fromEntries(
  Object.values(folders).flatMap((module) => Object.entries(module).filter(([name, value]) => /^[A-Z]/.test(name) && typeof value === "object" && value !== null && ("setup" in value || "render" in value || "__name" in value))),
)
const iconParts = Object.fromEntries(Object.entries(icons).filter(([name]) => /^Icon[A-Z]/.test(name)))

// What the printed script imports, as an app that installed every Vue folder would resolve it.
const modules: Record<string, Record<string, unknown>> = {
  vue: Vue,
  "@tabler/icons-vue": icons,
  "@/lib/emoji-data": emojiData,
  ...Object.fromEntries(Object.entries(folders).map(([file, module]) => [`@/components/ui/${file.split("/").at(-2)}`, module])),
}

/** Runs the printed script and returns what it declares, as `<script setup>` hands it to the template. */
async function runScript(code: string): Promise<Record<string, unknown>> {
  const source = /<script setup lang="ts">\n([\s\S]*?)\n<\/script>/.exec(code)?.[1]
  if (!source) return {}
  const { code: js } = await transformWithOxc(source, "Example.ts", { lang: "ts" })
  const declared = [...source.matchAll(/^const (\w+)/gm)].map((match) => match[1])
  let body = js.replace(/^import \{([^}]*)\} from "([^"]+)";?$/gm, (_, names: string, from: string) => {
    expect(modules[from], `the script imports ${from}`).toBeDefined()
    return `const {${names.replace(/\bas\b/g, ":")}} = __modules[${JSON.stringify(from)}];`
  })
  expect(body, "every import resolves").not.toMatch(/^import /m)
  // The transform marks the file a module; the function body is not one.
  body = body.replace(/^export \{\s*\};?$/gm, "")
  return new Function("__modules", `${body}\nreturn { ${declared.join(", ")} }`)(modules)
}

/** Each event the template listens to on a part is one that part emits; a click also reaches a part's root element. */
function expectEmitted(code: string) {
  const template = /<template>\n([\s\S]*)\n<\/template>$/.exec(code)![1]
  for (const [, part, attrs] of template.matchAll(/<([A-Z]\w*)((?:\s[^<>]*?)?)\/?>/g)) {
    for (const [, event] of attrs.matchAll(/\s@([\w:-]+)=/g)) {
      if (event === "click") continue
      // A part that shows a control only while something listens (AttachmentPreview's remove button) takes the
      // listener as an onRemove prop instead of declaring the event.
      const { emits = [], props = {} } = vueParts[part] as { emits?: string[] | Record<string, unknown>; props?: string[] | Record<string, unknown> }
      const kebabName = (name: string) => name.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)
      const listeners = [
        ...(Array.isArray(emits) ? emits : Object.keys(emits)).map(kebabName),
        ...(Array.isArray(props) ? props : Object.keys(props)).filter((name) => /^on[A-Z]/.test(name)).map((name) => kebabName(name[2].toLowerCase() + name.slice(3))),
      ]
      expect(listeners, `${part} emits ${event}`).toContain(kebabName(event))
    }
  }
}

/**
 * The markup of the code a docs cell prints for Vue: its template compiled and rendered with the real components, and
 * the sample data its script declares.
 */
async function renderVue(code: string) {
  const template = /<template>\n([\s\S]*)\n<\/template>$/.exec(code)![1]
  const compiled = compileTemplate({ source: template, filename: "Example.vue", id: "example", compilerOptions: { mode: "function" } })
  expect(compiled.errors).toEqual([])
  const render = new Function("Vue", compiled.code)(Vue) as Vue.ComponentOptions["render"]
  // A name the React code also leaves to the app (a handler such as goToPage) comes from the docs scope, as React's does.
  const declared = await runScript(code)
  const app = Vue.createSSRApp({ setup: () => ({ ...exampleHandlers, ...declared }), render })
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
let allCells = 0

describe("the Vue code on the docs pages", () => {
  test("every component with a Vue folder has one", () => {
    expect(withVue.length).toBeGreaterThan(40)
  })

  test.each(withVue)("%s: each cell's Vue code renders what its React code renders", async (name) => {
    for (const { label, tree } of cells(name)) {
      allCells++
      const code = vueCode(tree)
      expect(code, `${label} prints Vue code`).toBeDefined()
      if (!code) continue
      printedCells++
      expectEmitted(code)
      const react = thumbGlide(reactHtml(React.createElement(React.Fragment, null, ...renderJsx(tree, { components: scopeComponents, values: exampleHandlers }))))
      const vue = await renderVue(code)
      expect(slotsOf(vue), `${label}\n${code}\nVue markup:\n${vue}\nReact markup:\n${react}`).toEqual(slotsOf(react))
      expect(text(vue), label).toBe(text(react))
    }
  })

  test("every cell prints Vue code", () => {
    expect(printedCells).toBeGreaterThan(500)
    expect(printedCells).toBe(allCells)
  })
})
