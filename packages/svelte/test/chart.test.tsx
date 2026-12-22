import { afterEach, describe, expect, test } from "vitest"
import { flushSync, tick } from "svelte"

import * as RC from "@/registry/werewolf/ui/chart"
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
import { dom, mountSvelte, reactHtml, sv, svelteHtml, ui } from "./helpers/parity"

const chart = sv(ui("chart", "Chart"), `<Chart {...p} />`, "let p = $props()")

// The whole tree is compared: every element, its classes, attributes and inline style, in order. Each framework makes
// its own chart id, so the id is written as UID in both. The browser writes a style as `name: value`, so a style is
// compared without the space after the colon. jsdom drops rx and ry from a style, though browsers read them on a
// rect, so the markup leaves them out here and a test below checks them in the drawn tree. Comments and the blank text between elements are left out.
function canonical(html: string): string {
  const host = dom(html)
  const uid = host.querySelector("figure")?.getAttribute("aria-labelledby")?.replace(/title$/, "")
  const walk = (node: Element): string => {
    const attrs = [...node.attributes]
      .map((a) => (a.name === "class" ? `class="${[...node.classList].sort().join(" ")}"` : a.name === "style" ? `style="${a.value.replace(/;\s*$/, "").split(/;\s*/).map((d) => d.replace(/:\s*/, ":")).filter((d) => !/^r[xy]:/.test(d)).sort().join(";")}"` : `${a.name}="${a.value}"`))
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
  const b = canonical(await svelteHtml(chart, config))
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

  test("the empty action is a snippet", async () => {
    const a = canonical(reactHtml(<RC.Chart type="line" label={label} data={[]} series={sampleChartSeries} emptyAction={<a href="/import">Import data</a>} />))
    const b = canonical(
      await svelteHtml(
        sv(ui("chart", "Chart"), `<Chart type="line" {label} data={[]} {series}>{#snippet emptyAction()}<a href="/import">Import data</a>{/snippet}</Chart>`, "let { label, series } = $props()"),
        { label, series: sampleChartSeries },
      ),
    )
    expect(b).toBe(a)
  })

  test("native attributes reach the figure, and aria-describedby joins the chart's own", async () => {
    const config = { type: "line", label, data: sampleChartRows, series: sampleChartSeries, description: "Visits by day", id: "visits", "aria-describedby": "note" } as const
    const a = canonical(reactHtml(<RC.Chart {...config} className="max-w-96" />))
    const b = canonical(await svelteHtml(chart, { ...config, class: "max-w-96" }))
    expect(b).toBe(a)
  })
})

test("a rounded mark keeps rx and ry in its style", async () => {
  const { ChartPlot } = await import("@/registry/werewolf/svelte/lib/chart/plot")
  const { chartEntries, styleText } = await import("@/registry/werewolf/svelte/lib/chart/h")
  const { chartFormatter, chartLabels } = await import("@/registry/werewolf/svelte/lib/chart/model")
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
  const props = { type: "line", label, data: sampleChartRows, series: sampleChartSeries } as const
  const legendButtons = (host: HTMLElement) => [...host.querySelectorAll<HTMLButtonElement>("[data-slot=chart-legend] button")]

  test("a legend toggle hides a series and reports it through bind:hiddenSeries", async () => {
    const { host, destroy } = await mountSvelte(
      sv(ui("chart", "Chart"), `<Chart {...p} bind:hiddenSeries /><output>{JSON.stringify(hiddenSeries ?? null)}</output>`, "let { p } = $props()\nlet hiddenSeries = $state<string[] | undefined>()"),
      { p: props },
    )
    expect(legendButtons(host).map((b) => b.getAttribute("aria-pressed"))).toEqual(["true", "true", "true"])
    legendButtons(host)[1].click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe('["readers"]')
    expect(legendButtons(host)[1].getAttribute("aria-pressed")).toBe("false")
    destroy()
  })

  test("a bound hiddenSeries wins over the chart's own state", async () => {
    const { host, destroy } = await mountSvelte(
      sv(ui("chart", "Chart"), `<Chart {...p} bind:hiddenSeries /><button id="show" onclick={() => (hiddenSeries = [])}>show</button>`, "let { p } = $props()\nlet hiddenSeries = $state<string[]>([\"visits\"])"),
      { p: props },
    )
    expect(legendButtons(host)[0].getAttribute("aria-pressed")).toBe("false")
    host.querySelector<HTMLButtonElement>("#show")!.click()
    flushSync()
    expect(legendButtons(host)[0].getAttribute("aria-pressed")).toBe("true")
    destroy()
  })

  test("focus inspects the first point, arrow keys move it and the announcement reads it", async () => {
    const { host, destroy } = await mountSvelte(chart, props)
    const surface = host.querySelector<HTMLElement>("[data-slot=chart-surface]")!
    const announcement = () => host.querySelector("[data-slot=chart-announcement]")!.textContent
    const key = (k: string) => {
      surface.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }))
      flushSync()
    }
    surface.focus()
    flushSync()
    expect(host.querySelector("[data-slot=chart-tooltip]")!.getAttribute("data-state")).toBe("open")
    expect(announcement()).toBe("Monday. Visits: 280")
    key("ArrowRight")
    expect(announcement()).toBe("Tuesday. Visits: 340")
    key("ArrowDown")
    expect(announcement()).toBe("Tuesday. Readers: 220")
    key("Escape")
    expect(host.querySelector("[data-slot=chart-tooltip]")!.getAttribute("data-state")).toBe("closed")
    expect(announcement()).toBe("")
    destroy()
  })

  test("the pointer on a mark inspects it, and a press outside the chart closes it", async () => {
    const { host, destroy } = await mountSvelte(chart, { type: "bar", label, data: sampleChartRows, series: sampleChartSeries })
    const mark = host.querySelector("[data-slot=chart-mark][data-row='2'][data-series='1']")!
    mark.dispatchEvent(Object.assign(new MouseEvent("pointermove", { bubbles: true, clientX: 40, clientY: 40 }), { pointerType: "mouse" }))
    flushSync()
    expect(host.querySelector("[data-slot=chart-tooltip]")!.getAttribute("data-state")).toBe("open")
    expect(host.querySelector("[data-slot=chart-tooltip] [data-active]")!.textContent).toContain("Readers")
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }))
    flushSync()
    expect(host.querySelector("[data-slot=chart-tooltip]")!.getAttribute("data-state")).toBe("closed")
    await tick()
    destroy()
  })

  test("the data table opens from its toggle", async () => {
    const { host, destroy } = await mountSvelte(chart, { ...props, table: "toggle" })
    expect(host.querySelector("[data-slot=chart-data]")!.classList.contains("sr-only")).toBe(true)
    host.querySelector<HTMLButtonElement>("[data-slot=chart-data-toggle]")!.click()
    flushSync()
    expect(host.querySelector("[data-slot=chart-data]")!.classList.contains("min-w-0")).toBe(true)
    expect(host.querySelector("[data-slot=chart-data-toggle]")!.getAttribute("aria-expanded")).toBe("true")
    destroy()
  })
})
