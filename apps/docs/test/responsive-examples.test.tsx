import { renderToStaticMarkup } from "react-dom/server"
import { expect, test } from "vitest"
import { responsiveExamples } from "@/lib/responsive-examples"
import { parseJsx, printJsx, renderJsx } from "@/lib/jsx-lite"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { previewCode, previewTree, defaultValues, controlsFor } from "@/lib/previews"
import { SPECS } from "@/lib/specs"

const fit = (code: string) => responsiveExamples(parseJsx(code))

// Evaluate emitted CSS arithmetic with the two exported input-size sets.
function length(expression: string, tokens: Record<string, number>) {
  const arithmetic = expression.replace(/var\(--([a-z-]+)\)/g, (_, token: string) => String(tokens[token]))
    .replace(/calc\(/g, "(").replace(/max\(/g, "Math.max(")
  return Function(`return ${arithmetic}`)() as number
}

test("wrapped tab and toggle rows keep minimum hit areas separate for mouse and touch", () => {
  for (const touch of [false, true]) {
    const tokens: Record<string, number> = {
      "size-element-sm": 28, "size-element-md": touch ? 36 : 32,
      "size-element-lg": touch ? 44 : 36, "size-element-xl": touch ? 48 : 44,
      "size-target-min": touch ? 44 : 24, "spacing-xs": 4, "border-width": 1,
    }
    for (const size of ["sm", "md", "lg", "xl"]) {
      for (const variant of ["underline", "segmented"]) {
        const code = printJsx(fit(`<Tabs><TabsList size="${size}" variant="${variant}"><TabsTrigger value="a">A</TabsTrigger></TabsList></Tabs>`))
        const height = length(code.match(/h-\[(calc\([^\]]+)\]/)![1], tokens)
        const gap = length(code.match(/gap-y-\[([^\]]+)\]/)![1], tokens)
        expect(height + gap, `${touch ? "touch" : "mouse"} ${variant} ${size}`).toBeGreaterThanOrEqual(tokens["size-target-min"])
        expect(gap).toBeGreaterThanOrEqual(tokens["spacing-xs"])
      }
      const code = printJsx(fit(`<ToggleGroup type="single" aria-label="Alignment" size="${size}"><ToggleGroupItem value="left">Left</ToggleGroupItem></ToggleGroup>`))
      const gap = length(code.match(/gap-y-\[([^\]]+)\]/)![1], tokens)
      expect(tokens[`size-element-${size}`] + gap).toBeGreaterThanOrEqual(tokens["size-target-min"])
    }
  }
})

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
