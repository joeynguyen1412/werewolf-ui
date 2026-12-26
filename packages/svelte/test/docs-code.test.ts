import * as React from "react"
import fs from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"

import { SPECS } from "@/lib/specs"
import { controlsFor, defaultValues, previewTree, variantTrees, visualEnums } from "@/lib/previews"
import { parseJsx, renderJsx, type JsxNode } from "@/lib/jsx-lite"
import { responsiveExamples } from "@/lib/responsive-examples"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { hasSvelte } from "@/lib/framework-support"
import { SVELTE_CHILD_PARTS, svelteCode } from "@/lib/svelte-code"
import { mountSvelte, shape, text } from "./helpers/parity"

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

/**
 * The printed code as a component the test can compile: the app's import paths point at the registry, and a name the
 * React code also leaves to the app (a handler such as goToPage) comes from the docs scope, as React's does.
 */
function runnable(code: string): string {
  let source = code.replaceAll('from "$lib/components/ui/', 'from "@/registry/werewolf/svelte/ui/').replaceAll('from "$lib/emoji-data"', 'from "@/registry/werewolf/lib/emoji-data"')
  const declared = new Set([...source.matchAll(/^\s*(?:const|let|import)\s+(?:\{[^}]*\}|(\w+))/gm)].flatMap((match) => (match[1] ? [match[1]] : [])))
  for (const match of source.matchAll(/^\s*import \{([^}]*)\}/gm)) for (const name of match[1].split(",")) declared.add(name.trim())
  for (const match of source.matchAll(/\{#snippet (\w+)\(/g)) declared.add(match[1])
  const scope = Object.keys(exampleHandlers).filter((name) => !declared.has(name) && new RegExp(`\\b${name}\\b`).test(source))
  if (scope.length) {
    const line = `  let { __scope }: { __scope: Record<string, any> } = $props()\n  const { ${scope.join(", ")} } = __scope`
    source = source.includes('<script lang="ts">') ? source.replace("</script>", `${line}\n</script>`) : `<script lang="ts">\n${line}\n</script>\n\n${source}`
  }
  return source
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

/** What the printed Svelte code renders once mounted in the page, portals included. */
async function sveltePage(code: string): Promise<string> {
  const mounted = await mountSvelte(runnable(code), { __scope: exampleHandlers })
  await new Promise((resolve) => setTimeout(resolve, 20))
  const html = document.body.innerHTML.replace(/<!--[\s\S]*?-->/g, "")
  mounted.destroy()
  document.body.innerHTML = ""
  return html
}

const withSvelte = Object.values(SPECS).filter(hasSvelte).map((spec) => spec.name)
// What the primitives write on their own, which the component tests compare one by one. Here only the props and
// snippets the printed code passes matter. data-ready comes two frames after Slider draws, so a slow run reads it on one
// side only.
const IGNORE = /^(?:tabindex|dir|style|data-active|data-orientation|aria-orientation|aria-controls|data-disabled|aria-disabled|data-aria-hidden|aria-hidden|data-dismissable-layer|data-side|data-align|data-state|data-initial|data-ready|aria-autocomplete|aria-haspopup|aria-labelledby|aria-describedby)$/
// The React image is added in the browser once it loads; the Svelte one is on the page from the start, hidden.
const slotsOf = (html: string) => shape(html, { ignore: IGNORE }).filter((part) => part.slot !== "avatar-image")
let printedCells = 0
let allCells = 0

describe("the Svelte code on the docs pages", () => {
  test("the parts the printer gives a child snippet are the parts that take one", () => {
    const ui = path.resolve(import.meta.dirname, "../../../registry/werewolf/svelte/ui")
    const takesChild = fs
      .readdirSync(ui)
      .flatMap((folder) => fs.readdirSync(path.join(ui, folder)).filter((file) => /^[A-Z]\w*\.svelte$/.test(file)).map((file) => path.join(ui, folder, file)))
      .filter((file) => /let \{[^}]*\bchild\b|@render child\(|\{child\}/.test(fs.readFileSync(file, "utf8")))
      .map((file) => path.basename(file, ".svelte"))
    expect([...SVELTE_CHILD_PARTS].sort()).toEqual(takesChild.sort())
  })

  test("every component with a Svelte folder has one", () => {
    expect(withSvelte.length).toBe(85)
  })

  test.each(withSvelte)("%s: each cell's Svelte code renders what its React code renders", async (name) => {
    for (const { label, tree } of cells(name)) {
      allCells++
      const code = svelteCode(tree)
      expect(code, `${label} prints Svelte code`).toBeDefined()
      if (!code) continue
      printedCells++
      const react = await reactPage(tree)
      const svelte = await sveltePage(code)
      expect(slotsOf(svelte), `${label}\n${code}\nSvelte markup:\n${svelte}\nReact markup:\n${react}`).toEqual(slotsOf(react))
      expect(text(svelte), `${label}\n${code}`).toBe(text(react))
    }
  })

  test("every cell prints Svelte code", () => {
    expect(printedCells).toBeGreaterThan(500)
    expect(printedCells).toBe(allCells)
  })
})
