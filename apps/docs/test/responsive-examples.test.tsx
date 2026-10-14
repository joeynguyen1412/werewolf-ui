import { renderToStaticMarkup } from "react-dom/server"
import { expect, test } from "vitest"
import { responsiveExamples } from "@/lib/responsive-examples"
import { parseJsx, printJsx, renderJsx } from "@/lib/jsx-lite"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { previewCode, previewTree, defaultValues, controlsFor } from "@/lib/previews"
import { SPECS } from "@/lib/specs"

const fit = (code: string) => responsiveExamples(parseJsx(code))

test("responsive examples retain names, content and state and can be copied without a second adaptation", () => {
  const tree = fit('<ToggleGroup type="single" aria-label="Alignment" defaultValue="left" size="xl"><ToggleGroupItem value="left">Left</ToggleGroupItem><ToggleGroupItem value="right">Right</ToggleGroupItem></ToggleGroup>')
  expect(responsiveExamples(tree)).toEqual(tree)
  expect(parseJsx(printJsx(tree))).toEqual(tree)
  const html = renderToStaticMarkup(<>{renderJsx(tree, { components: scopeComponents, values: exampleHandlers })}</>)
  expect(html).toContain('aria-label="Alignment"')
  expect(html).toContain('aria-checked="true"')
  expect(html).toContain('flex-wrap')
  expect(html).toContain('>Left<')
  expect(html).toContain('>Right<')
})

test("wrapped Tabs preserve each size's trigger geometry in both list variants", () => {
  for (const variant of ["underline", "segmented"]) {
    for (const size of ["sm", "md", "lg", "xl"]) {
      const code = previewCode(previewTree(SPECS.tabs, { ...defaultValues(controlsFor(SPECS.tabs)), variant, size, fullWidth: true }))
      expect(code).toContain('h-auto max-w-full flex-wrap')
      expect(code).toContain(`var(--size-element-${size})`)
      expect(code).toContain('defaultValue="overview"')
      expect(code).toContain('value="settings"')
    }
  }
})

test("table adaptation retains every row, column and value", () => {
  for (const example of SPECS.table.examples) {
    const original = parseJsx(example.code)
    const adapted = responsiveExamples(original)
    const originalHtml = renderToStaticMarkup(<>{renderJsx(original, { components: scopeComponents, values: exampleHandlers })}</>)
    const adaptedHtml = renderToStaticMarkup(<>{renderJsx(adapted, { components: scopeComponents, values: exampleHandlers })}</>)
    for (const tag of ["tr", "th", "td"]) expect(adaptedHtml.match(new RegExp(`<${tag}[ >]`, "g"))?.length).toBe(originalHtml.match(new RegExp(`<${tag}[ >]`, "g"))?.length)
    expect(adaptedHtml.replace(/ class="[^"]*"/g, "")).toBe(originalHtml.replace(/ class="[^"]*"/g, ""))
  }
})
