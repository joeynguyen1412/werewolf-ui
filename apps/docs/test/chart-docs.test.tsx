import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"
import ts from "typescript"
import { renderToStaticMarkup } from "react-dom/server"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { SPECS } from "@/lib/specs"
import { CHART_GROUPED_PROPS, chartPropGroups } from "@/lib/chart-docs"

const root = path.resolve(import.meta.dirname, "../../..")
const read = (file: string) => readFileSync(path.join(root, file), "utf8")
const types = ["line", "area", "bar", "sparkline", "composition", "donut", "funnel", "timeline", "cohort", "uptime", "activity"]

describe("Chart documentation contract", () => {
  test("declares the approved typed API and keeps its spec draft", () => {
    const spec = JSON.parse(read("components/chart.spec.json"))
    expect(spec.status).toBe("draft")
    expect(spec.props.type.values).toEqual(types)
    for (const prop of ["data", "series", "range", "marker", "columns", "thresholds", "hiddenSeries", "formatValue", "labels"]) {
      expect(spec.props[prop].tsType).toBeTruthy()
    }
    expect(spec.tokens.base.root).toEqual({ "font-family": "font-family-sans", "font-size": "font-size-sm", color: "color-text-primary", gap: "spacing-md" })
  })

  test("keeps examples for behaviors the type switcher cannot show, and every type through the playground", () => {
    const spec = JSON.parse(read("components/chart.spec.json"))
    const examples = spec.examples.map((example: { code: string }) => example.code).join("\n")
    expect(spec.examples.length).toBeLessThanOrEqual(20)
    expect(examples).not.toContain("ChartDashboards")
    const defaults = defaultValues(controlsFor(SPECS.chart))
    for (const type of types) expect(previewCode(previewTree(SPECS.chart, { ...defaults, type }))).toContain(`type="${type}"`)
    for (const variant of ["normal", "grouped", "stacked", "percentage", "horizontal"]) {
      const layout: Record<string, string> = variant === "normal" ? { type: "area", stack: "normal" } : variant === "horizontal" ? { type: "bar", orientation: "horizontal" } : { type: "bar", layout: variant }
      expect(previewCode(previewTree(SPECS.chart, { ...defaults, ...layout }))).toContain(`"${variant}"`)
    }
  })

  test("every chart prop belongs to a docs group, and each type shows only its own props", () => {
    const spec = JSON.parse(read("components/chart.spec.json"))
    for (const name of Object.keys(spec.props)) expect(CHART_GROUPED_PROPS.has(name), `${name} has no group`).toBe(true)
    for (const name of CHART_GROUPED_PROPS) expect(spec.props[name], `${name} is not in the spec`).toBeTruthy()
    expect(chartPropGroups("line").essential).toEqual(["type", "label", "data", "series", "description", "height", "legend", "table"])
    expect(chartPropGroups("bar").specific).toEqual(expect.arrayContaining(["orientation", "layout", "compact"]))
    expect(chartPropGroups("line").specific).not.toEqual(expect.arrayContaining(["layout", "stack"]))
    expect(chartPropGroups("timeline").specific).toEqual(["range", "marker"])
    for (const name of ["labels", "formatValue", "formatX", "locale", "xScale", "domain", "axes", "grid", "hiddenSeries", "defaultHiddenSeries", "onHiddenSeriesChange", "interactive", "pending"]) {
      expect(chartPropGroups("line").advanced).toContain(name)
    }
  })

  test("registers all private chart modules and docs entry points", () => {
    const registry = JSON.parse(read("registry.json"))
    const chart = registry.items.find((item: { name: string }) => item.name === "chart")
    expect(chart.categories).toContain("Data display")
    expect(chart.registryDependencies).toEqual(expect.arrayContaining(["@werewolf/utils", "@werewolf/button", "@werewolf/table"]))
    expect(chart.files.map((file: { path: string }) => file.path)).toEqual(expect.arrayContaining([
      "registry/werewolf/ui/chart.tsx", "registry/werewolf/lib/chart/types.ts", "registry/werewolf/lib/chart/model.ts",
      "registry/werewolf/lib/chart/geometry.ts", "registry/werewolf/lib/chart/plot.ts",
    ]))
    expect(read("apps/docs/lib/specs.ts")).toContain("chart: chartSpec")
    expect(read("apps/docs/lib/example-scope.ts")).not.toContain("ChartDashboards")
  })

})


describe("Chart rendered and copied examples", () => {
  test.each(SPECS.chart.examples)("$title renders without invalid data", example => {
    const markup = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
    expect(markup).toContain('data-slot="chart"')
    expect(markup).not.toContain('data-slot="chart-invalid"')
    expect(markup).not.toMatch(/NaN|Infinity/)
  })
  test("all copied examples and playground forms compile against installed public exports", () => {
    const defaults = defaultValues(controlsFor(SPECS.chart))
    const trees = [...SPECS.chart.examples.map(example => parseJsx(example.code)), ...types.map(type => previewTree(SPECS.chart, { ...defaults, type }))]
    const files = new Map(trees.map((tree, index) => [path.join(root, `apps/docs/chart-copy-${index}.tsx`), previewCode(tree)]))
    const config = ts.readConfigFile(path.join(root, "apps/docs/tsconfig.json"), ts.sys.readFile)
    const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, path.join(root, "apps/docs"))
    const options = { ...parsed.options, incremental: false, lib: ["lib.es2022.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"], paths: { ...parsed.options.paths, "@/components/ui/*": ["../../registry/werewolf/ui/*"] } }
    const host = ts.createCompilerHost(options)
    const originalGetSourceFile = host.getSourceFile.bind(host)
    host.getSourceFile = (file, languageVersion, onError, shouldCreateNewSourceFile) => files.has(file) ? ts.createSourceFile(file, files.get(file)!, languageVersion, true, ts.ScriptKind.TSX) : originalGetSourceFile(file, languageVersion, onError, shouldCreateNewSourceFile)
    const originalFileExists = host.fileExists.bind(host)
    host.fileExists = file => files.has(file) || originalFileExists(file)
    const program = ts.createProgram([...files.keys()], options, host)
    const errors = ts.getPreEmitDiagnostics(program).filter(item => item.category === ts.DiagnosticCategory.Error)
    expect(errors.map(item => `${item.file?.fileName}:${item.file && item.start !== undefined ? item.file.getLineAndCharacterOfPosition(item.start).line + 1 : 0}: ${ts.flattenDiagnosticMessageText(item.messageText, "\n")}`)).toEqual([])
  }, 60_000)
})
