import { afterEach, describe, expect, test } from "vitest"
import { h, nextTick } from "vue"
import { mount } from "@vue/test-utils"

import * as RC from "@/registry/werewolf/ui/chart"
import * as VC from "@/registry/werewolf/vue/ui/chart"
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
import { dom, reactHtml, vueHtml } from "./helpers/parity"

// The whole tree is compared: every element, its classes, attributes and inline style, in order. Each framework makes
// its own chart id, so the id is written as UID in both. Comments and the blank text between elements are left out.
function canonical(html: string): string {
  const host = dom(html)
  const uid = host.querySelector("figure")?.getAttribute("aria-labelledby")?.replace(/title$/, "")
  const walk = (node: Element): string => {
    const attrs = [...node.attributes]
      .map((a) => (a.name === "class" ? `class="${[...node.classList].sort().join(" ")}"` : a.name === "style" ? `style="${a.value.replace(/;\s*$/, "").split(/;\s*/).sort().join(";")}"` : `${a.name}="${a.value}"`))
      .sort()
    const children = [...node.childNodes]
      .map((child) => (child.nodeType === 1 ? walk(child as Element) : child.nodeType === 3 ? child.textContent!.trim() : ""))
      .filter(Boolean)
    return `<${node.tagName.toLowerCase()} ${attrs.join(" ")}>${children.join("")}</${node.tagName.toLowerCase()}>`
  }
  const out = [...host.children].map(walk).join("\n")
  return uid ? out.split(uid).join("UID") : out
}

type Config = Record<string, unknown>
async function expectSame(config: Config) {
  const a = canonical(reactHtml(<RC.Chart {...(config as RC.ChartProps)} />))
  const b = canonical(await vueHtml(VC.Chart, config))
  expect(b.split("><").join(">\n<")).toBe(a.split("><").join(">\n<"))
}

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

describe("Chart markup", () => {
  test.each(CASES)("%s", async (_, config) => {
    await expectSame(config)
  })

  test("the empty action is a slot", async () => {
    const a = canonical(reactHtml(<RC.Chart type="line" label={label} data={[]} series={sampleChartSeries} emptyAction={<a href="/import">Import data</a>} />))
    const b = canonical(await vueHtml(VC.Chart, { type: "line", label, data: [], series: sampleChartSeries }, { "empty-action": () => h("a", { href: "/import" }, "Import data") }))
    expect(b).toBe(a)
  })

  test("native attributes reach the figure, and aria-describedby joins the chart's own", async () => {
    const config = { type: "line", label, data: sampleChartRows, series: sampleChartSeries, description: "Visits by day", id: "visits", "aria-describedby": "note" } as const
    const a = canonical(reactHtml(<RC.Chart {...config} className="max-w-96" />))
    const b = canonical(await vueHtml(VC.Chart, { ...config, class: "max-w-96" }))
    expect(b).toBe(a)
  })
})

describe("Chart behavior", () => {
  const props = { type: "line", label, data: sampleChartRows, series: sampleChartSeries } as const

  test("a legend toggle hides a series and reports it through v-model:hiddenSeries", async () => {
    const wrapper = mount(VC.Chart, { props, attachTo: document.body })
    const toggles = wrapper.findAll("[data-slot=chart-legend] button")
    expect(toggles.map((b) => b.attributes("aria-pressed"))).toEqual(["true", "true", "true"])
    await toggles[1].trigger("click")
    expect(wrapper.emitted("update:hiddenSeries")?.at(-1)).toEqual([["readers"]])
    expect(wrapper.findAll("[data-slot=chart-legend] button")[1].attributes("aria-pressed")).toBe("false")
    wrapper.unmount()
  })

  test("a bound hiddenSeries wins over the chart's own state", async () => {
    const wrapper = mount(VC.Chart, { props: { ...props, hiddenSeries: ["visits"] }, attachTo: document.body })
    expect(wrapper.findAll("[data-slot=chart-legend] button")[0].attributes("aria-pressed")).toBe("false")
    await wrapper.setProps({ hiddenSeries: [] })
    expect(wrapper.findAll("[data-slot=chart-legend] button")[0].attributes("aria-pressed")).toBe("true")
    wrapper.unmount()
  })

  test("focus inspects the first point, arrow keys move it and the announcement reads it", async () => {
    const wrapper = mount(VC.Chart, { props, attachTo: document.body })
    const surface = wrapper.find("[data-slot=chart-surface]")
    ;(surface.element as HTMLElement).focus()
    await nextTick()
    expect(wrapper.find("[data-slot=chart-tooltip]").attributes("data-state")).toBe("open")
    expect(wrapper.find("[data-slot=chart-announcement]").text()).toBe("Monday. Visits: 280")
    await surface.trigger("keydown", { key: "ArrowRight" })
    expect(wrapper.find("[data-slot=chart-announcement]").text()).toBe("Tuesday. Visits: 340")
    await surface.trigger("keydown", { key: "ArrowDown" })
    expect(wrapper.find("[data-slot=chart-announcement]").text()).toBe("Tuesday. Readers: 220")
    await surface.trigger("keydown", { key: "Escape" })
    expect(wrapper.find("[data-slot=chart-tooltip]").attributes("data-state")).toBe("closed")
    expect(wrapper.find("[data-slot=chart-announcement]").text()).toBe("")
    wrapper.unmount()
  })

  test("the pointer on a mark inspects it, and a press outside the chart closes it", async () => {
    const wrapper = mount(VC.Chart, { props: { type: "bar", label, data: sampleChartRows, series: sampleChartSeries }, attachTo: document.body })
    const mark = wrapper.find("[data-slot=chart-mark][data-row='2'][data-series='1']")
    await mark.trigger("pointermove", { clientX: 40, clientY: 40 })
    expect(wrapper.find("[data-slot=chart-tooltip]").attributes("data-state")).toBe("open")
    expect(wrapper.find("[data-slot=chart-tooltip] [data-active]").text()).toContain("Readers")
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }))
    await nextTick()
    expect(wrapper.find("[data-slot=chart-tooltip]").attributes("data-state")).toBe("closed")
    wrapper.unmount()
  })

  test("the data table opens from its toggle", async () => {
    const wrapper = mount(VC.Chart, { props: { ...props, table: "toggle" }, attachTo: document.body })
    expect(wrapper.find("[data-slot=chart-data]").classes()).toContain("sr-only")
    await wrapper.find("[data-slot=chart-data-toggle]").trigger("click")
    expect(wrapper.find("[data-slot=chart-data]").classes()).toContain("min-w-0")
    expect(wrapper.find("[data-slot=chart-data-toggle]").attributes("aria-expanded")).toBe("true")
    wrapper.unmount()
  })
})
