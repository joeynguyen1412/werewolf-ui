import { afterEach, describe, expect, test } from "vitest"

import * as RC from "@/registry/werewolf/ui/chart"
import { ChartPlot } from "@/registry/werewolf/angular/lib/chart/plot"
import { chartEntries, styleText } from "@/registry/werewolf/angular/lib/chart/h"
import { chartFormatter, chartLabels } from "@/registry/werewolf/angular/lib/chart/model"
import { Chart } from "@/registry/werewolf/angular/ui/chart"
import {
  sampleChartActivity,
  sampleChartCohorts,
  sampleChartLabels,
  sampleChartParts,
  sampleChartRanges,
  sampleChartRows,
  sampleChartSeries,
  sampleChartUptime,
  sampleCohortColumns,
  sampleComparisonRows,
  sampleComparisonSeries,
  sampleEightRows,
  sampleEightSeries,
  sampleFunnelParts,
  sampleLinearRows,
  sampleMissingRows,
  sampleSignedRows,
  sampleSignedSeries,
  sampleSparkSeries,
  sampleZeroParts,
} from "../../../apps/docs/lib/chart-samples"
import { $, change, key, show } from "./helpers/act"
import { angularOf, sameAsReact } from "./helpers/from-react"
import { angularHtml, dom, reactHtml } from "./helpers/parity"

type Config = Record<string, unknown>

afterEach(() => {
  document.body.innerHTML = ""
})

const label = "Weekly activity"
const CASES: [string, Config][] = [
  ["line", { type: "line", label, data: sampleChartRows, series: sampleChartSeries }],
  ["line, time scale, missing values, description", { type: "line", label, data: sampleMissingRows, series: sampleChartSeries, xScale: "time", description: "Visits by day" }],
  ["line, comparison", { type: "line", label, data: sampleComparisonRows, series: sampleComparisonSeries, benchmark: { value: 300, label: "Goal" } }],
  ["area, stacked, linear", { type: "area", label, data: sampleLinearRows, series: sampleChartSeries, stack: "normal", xScale: "linear" }],
  ["bar, grouped, table toggle", { type: "bar", label, data: sampleChartRows, series: sampleChartSeries, table: "toggle" }],
  ["bar, horizontal, stacked", { type: "bar", label, data: sampleChartRows, series: sampleChartSeries, orientation: "horizontal", layout: "stacked" }],
  ["bar, percentage, eight series", { type: "bar", label, data: sampleEightRows, series: sampleEightSeries, layout: "percentage" }],
  ["bar, signed values", { type: "bar", label, data: sampleSignedRows, series: sampleSignedSeries }],
  ["bar, compact", { type: "bar", label, data: sampleChartRows.slice(0, 1), series: sampleChartSeries, compact: true, domain: [0, 1000] }],
  ["sparkline, extremes", { type: "sparkline", label, data: sampleChartRows, series: sampleSparkSeries, markers: "extremes" }],
  ["composition", { type: "composition", label, data: sampleChartParts }],
  ["donut, all zero", { type: "donut", label, data: sampleZeroParts }],
  ["donut", { type: "donut", label, data: sampleChartParts, table: "visible" }],
  ["funnel, horizontal", { type: "funnel", label, data: sampleFunnelParts, orientation: "horizontal" }],
  ["timeline", { type: "timeline", label, data: sampleChartRanges, range: [0, 28], marker: { value: 14, label: "Checkpoint" } }],
  ["cohort", { type: "cohort", label, data: sampleChartCohorts, columns: sampleCohortColumns, labels: sampleChartLabels }],
  ["uptime", { type: "uptime", label, data: sampleChartUptime }],
  ["activity, Monday first", { type: "activity", label, data: sampleChartActivity, weekStartsOn: 1 }],
  ["hidden series, no legend, height", { type: "line", label, data: sampleChartRows, series: sampleChartSeries, defaultHiddenSeries: ["readers"], legend: false, height: 160 }],
  ["all series hidden", { type: "line", label, data: sampleChartRows, series: sampleChartSeries, defaultHiddenSeries: ["visits", "readers", "members"] }],
  ["empty and pending", { type: "line", label, data: [], series: sampleChartSeries, pending: true }],
  ["empty", { type: "bar", label, data: [], series: sampleChartSeries }],
  ["invalid", { type: "line", label, data: sampleChartRows, series: [] }],
  ["not interactive, locale, value format", { type: "line", label, data: sampleChartRows, series: sampleChartSeries, interactive: false, locale: "de", formatValue: (value: number) => `${value} pts` }],
]

/** Every element drawn in the plot and the legend's keys, with all its attributes. A chart's own id reads UID. */
function drawing(html: string) {
  const host = dom(html)
  const uid = $(host, "figure").getAttribute("aria-labelledby")!.replace(/title$/, "")
  const walk = (node: Element): string => {
    const attributes = [...node.attributes]
      .filter(({ name }) => !/^(?:ng|_ng)/.test(name))
      .map(({ name, value }) => `${name}="${name === "style" ? value.replace(/:\s*/g, ":").replace(/;\s*/g, ";").replace(/;$/, "") : value.split(uid).join("UID")}"`)
      .sort()
    const children = [...node.childNodes].map((child) => (child instanceof Element ? walk(child) : child.nodeType === Node.TEXT_NODE ? child.textContent!.trim() : ""))
    return `<${[node.localName, ...attributes].join(" ")}>\n${children.filter(Boolean).join("\n")}`
  }
  return [...host.querySelectorAll("[data-slot=chart-surface] > *, [data-slot=chart-legend-glyph] > *")].map(walk).join("\n")
}

describe("Chart markup", () => {
  test.each(CASES)("%s", async (_, config) => {
    const react = <RC.Chart {...(config as RC.ChartProps)} />
    await sameAsReact(react)
    expect(drawing(await angularHtml(await angularOf(react)))).toBe(drawing(reactHtml(react)))
  })

  test("the empty action is a template", async () => {
    await sameAsReact(<RC.Chart type="line" label={label} data={[]} series={sampleChartSeries} emptyAction={<a href="/import">Import data</a>} />)
  })

  test("native attributes reach the figure, and aria-describedby joins the chart's own", async () => {
    await sameAsReact(<RC.Chart type="line" label={label} data={sampleChartRows} series={sampleChartSeries} description="Visits by day" id="visits" aria-describedby="note" className="max-w-96" />)
  })
})

test("a rounded mark keeps rx and ry in its style", () => {
  const chart = { type: "bar", label, data: sampleChartRows, series: sampleChartSeries } as const
  const styles: string[] = []
  const walk = (nodes: unknown) => {
    for (const { node } of chartEntries(nodes as never)) {
      if (typeof node === "string") continue
      if (node.props["data-slot"] === "chart-mark") styles.push(String(node.props.style))
      walk(node.children)
    }
  }
  walk(ChartPlot({ chart, width: 320, height: 256, uid: "c", hidden: new Set(), active: null, onInspect: () => {}, format: chartFormatter(chart), labels: chartLabels() }))
  expect(styles.length).toBeGreaterThan(0)
  expect(new Set(styles)).toEqual(new Set(["rx:var(--radius-inner);ry:var(--radius-inner)"]))
  expect(styleText({ fontSize: 12, opacity: 0.5, "--gap": 4 })).toBe("font-size:12px;opacity:0.5;--gap:4")
})

describe("Chart behavior", () => {
  const line = { type: "line", data: sampleChartRows, series: sampleChartSeries, hidden: undefined as string[] | undefined, table: "hidden", height: 256, pending: false }
  const chart = (fields: Partial<typeof line> = {}) =>
    show([Chart], '<ww-chart label="Weekly activity" [type]="type" [data]="data" [series]="series" [(hiddenSeries)]="hidden" [table]="table" [height]="height" [pending]="pending" />', { ...line, ...fields })
  const legend = (host: HTMLElement) => [...host.querySelectorAll<HTMLButtonElement>("[data-slot=chart-legend] button")]
  const tooltip = (host: HTMLElement) => $(host, "[data-slot=chart-tooltip]")
  const announcement = (host: HTMLElement) => $(host, "[data-slot=chart-announcement]").textContent
  const pointer = (target: EventTarget, type: string, pointerType = "mouse", clientX = 40) => target.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, clientX, clientY: 40 }), { pointerType }))

  test("a legend toggle hides a series, and the bound list says which are hidden", () => {
    const { host, state, fixture, draw } = chart()
    const pressed = () => legend(host).map((button) => button.getAttribute("aria-pressed"))
    expect(pressed()).toEqual(["true", "true", "true"])
    legend(host)[1].click()
    draw()
    expect(state.hidden).toEqual(["readers"])
    expect(pressed()).toEqual(["true", "false", "true"])
    change(fixture, { hidden: ["visits"] })
    expect(pressed()).toEqual(["false", "true", "true"])
    legend(host)[0].click()
    draw()
    expect(state.hidden).toEqual([])
  })

  test("focus inspects the first point, arrow keys move it and the announcement reads it", () => {
    const { host, draw } = chart()
    const surface = $(host, "[data-slot=chart-surface]")
    const press = (name: string) => (key(surface, name), draw(), announcement(host))
    surface.focus()
    draw()
    expect(tooltip(host).dataset["state"]).toBe("open")
    expect(announcement(host)).toBe("Monday. Visits: 280")
    expect(press("ArrowRight")).toBe("Tuesday. Visits: 340")
    expect(press("ArrowDown")).toBe("Tuesday. Readers: 220")
    expect(press("Escape")).toBe("")
    expect(tooltip(host).dataset["state"]).toBe("closed")
    tooltip(host).dispatchEvent(new Event("animationend"))
    draw()
    expect(tooltip(host)).toBeNull()
  })

  test("the pointer on a mark inspects it, and a press outside the chart closes it", () => {
    const { host, draw } = chart({ type: "bar" })
    pointer($(host, "[data-slot=chart-mark][data-row='2'][data-series='1']"), "pointermove")
    draw()
    expect(tooltip(host).dataset["state"]).toBe("open")
    expect($(tooltip(host), "[data-active]").textContent).toContain("Readers")
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }))
    draw()
    expect(tooltip(host).dataset["state"]).toBe("closed")
  })

  test("a redraw keeps the marks that are still there, and drops the rest", () => {
    const { host, fixture } = chart({ type: "bar" })
    const marks = () => [...host.querySelectorAll("[data-slot=chart-mark]")]
    const before = marks()
    change(fixture, { height: 200 })
    expect(marks()).toEqual(before)
    expect(marks()[0]).toBe(before[0])
    change(fixture, { data: sampleChartRows.slice(0, 2) })
    expect(marks().length).toBe(2 * sampleChartSeries.length)
    change(fixture, { data: [] })
    expect($(host, "[data-slot=chart-surface]")).toBeNull()
    change(fixture, { data: sampleChartRows })
    expect(marks().length).toBe(before.length)
  })

  test("the data table opens from its toggle", () => {
    const { host, draw } = chart({ table: "toggle" })
    const data = $(host, "[data-slot=chart-data]")
    expect(data.classList.contains("sr-only")).toBe(true)
    $(host, "[data-slot=chart-data-toggle]").click()
    draw()
    expect(data.classList.contains("min-w-0")).toBe(true)
    expect($(host, "[data-slot=chart-data-toggle]").getAttribute("aria-expanded")).toBe("true")
  })
})
