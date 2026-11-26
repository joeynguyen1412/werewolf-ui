// @vitest-environment jsdom
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { seriesDash } from "@/registry/werewolf/lib/chart/plot-shared"
import { ChartPlot } from "@/registry/werewolf/lib/chart/plot"
import type { ChartLabels, ChartPlotProps, ChartProps } from "@/registry/werewolf/lib/chart/types"
import { describe, expect, test } from "vitest"
import {
  cohortBucket,
  donutSector,
  lineSegments,
  normalizedShares,
  scaleLinear,
  stackValues,
  timelinePosition,
  uptimeSummary,
  valueDomain
} from "@/registry/werewolf/lib/chart/geometry"

describe("chart geometry", () => {
  test("signed stacks use independent positive and negative baselines", () => {
    expect(stackValues([5, -3, 7, -4, null])).toEqual([
      { start: 0, end: 5 },
      { start: 0, end: -3 },
      { start: 5, end: 12 },
      { start: -3, end: -7 },
      null
    ])
  })
  test("percentage rows share a common total and retain null values", () => {
    expect(normalizedShares([2, null, 6])).toEqual([25, null, 75])
    expect(normalizedShares([0, 0])).toEqual([0, 0])
    expect(stackValues(normalizedShares([2, 6]))).toEqual([
      { start: 0, end: 25 },
      { start: 25, end: 100 }
    ])
  })
  test("domains include zero for bars and signed area", () => {
    expect(valueDomain([5, null, 20], true)).toEqual([0, 20])
    expect(valueDomain([-5, 20], true)).toEqual([-5, 20])
    expect(valueDomain([5, 20], false)).toEqual([5, 20])
  })
  test("empty and constant domains cannot divide by zero", () => {
    expect(valueDomain([null], false)).toEqual([0, 1])
    expect(valueDomain([0, 0], true)).toEqual([0, 1])
    const domain = valueDomain([12, 12], false)
    expect(domain[0]).toBeLessThan(12)
    expect(domain[1]).toBeGreaterThan(12)
    expect(scaleLinear(12, domain, [0, 100])).toBe(50)
    expect(scaleLinear(12, [12, 12], [0, 100])).toBe(50)
  })
  test("null gaps create distinct paths and preserve isolated points", () => {
    expect(lineSegments([{ x: 0, y: 3 }, null, { x: 2, y: 5 }, { x: 3, y: 2 }])).toEqual([
      [{ x: 0, y: 3 }],
      [
        { x: 2, y: 5 },
        { x: 3, y: 2 }
      ]
    ])
  })
  test("a complete donut sector draws both halves of both circles", () => {
    const path = donutSector({ cx: 50, cy: 50, inner: 20, outer: 40, start: 0, end: Math.PI * 2 })
    expect(path.match(/ A /g)).toHaveLength(4)
    expect(path).toMatch(/ Z$/)
    expect(path).not.toMatch(/NaN|Infinity/)
  })
  test("empty donut sectors have no geometry and partial sectors remain finite", () => {
    expect(donutSector({ cx: 50, cy: 50, inner: 20, outer: 40, start: 0, end: 0 })).toBe("")
    expect(donutSector({ cx: 50, cy: 50, inner: 20, outer: 40, start: 0, end: Math.PI * 1.5 })).not.toMatch(
      /NaN|Infinity/
    )
  })
  test("timeline maps both bounds and omits markers beyond its range", () => {
    expect(timelinePosition(10, [10, 30], [40, 240])).toBe(40)
    expect(timelinePosition(30, [10, 30], [40, 240])).toBe(240)
    expect(timelinePosition(20, [10, 30], [40, 240])).toBe(140)
    expect(timelinePosition(31, [10, 30], [40, 240])).toBeNull()
    expect(timelinePosition(9, [10, 30], [40, 240])).toBeNull()
  })
  test("cohort uses five monotonic buckets with explicit missing values", () => {
    expect([0, 19, 20, 40, 60, 80, 100, null].map((value) => cohortBucket(value))).toEqual([
      0,
      0,
      1,
      2,
      3,
      4,
      4,
      null
    ])
    expect(cohortBucket(30, [10, 25, 50, 75])).toBe(2)
  })
  test("uptime averages known sample values and reports coverage", () => {
    expect(uptimeSummary([100, 80, null, 90])).toEqual({ availability: 90, known: 3, total: 4 })
    expect(uptimeSummary([null, null])).toEqual({ availability: null, known: 0, total: 2 })
  })
})

const plotLabels: ChartLabels = {
  start: "Start", end: "End", status: "Status", point: "Point",
  viewData: "View data",
  hideData: "Hide data",
  loading: "Loading",
  empty: "Empty",
  missing: "Missing",
  unobserved: "Unobserved",
  invalid: "Invalid",
  noSeries: "No series",
  zeroTotal: "Zero total",
  value: "Value",
  total: "Total",
  cohortSize: "Cohort size",
  conversion: "Conversion",
  share: "Share",
  coverage: "Coverage",
  success: "Operational",
  warning: "Degraded",
  danger: "Down",
  unknown: "Unknown",
  neutral: "No status",
  less: "Less",
  more: "More"
}
const plotSeries = [
  { id: "a", label: "Current" },
  { id: "b", label: "Previous", comparison: true }
]

describe("chart semantic formatting", () => {
  const currency = (value: number) => `$${value}`
  test("cohort percentages stay independent of raw formatting", () => {
    const dom = renderPlot({type:"cohort",label:"Retention",data:[{id:"a",label:"A",size:20,values:[72]}],columns:[{id:"w1",label:"Week 1"}]}, {format:currency})
    expect(dom.querySelector('td')?.textContent).toBe('72%')
    expect(dom.querySelector('[data-slot="chart-density-legend"]')?.textContent).not.toMatch(/\$/)
  })
  test("part shares stay percentages with a currency formatter", () => {
    const dom = renderPlot({type:"donut",label:"Revenue mix",data:plotItems}, {format:currency})
    const first = dom.querySelector('[data-slot="chart-part-labels"] li')
    expect([...first!.querySelectorAll("span")].map(span => span.textContent)).toEqual(["One", "$12", "60%"])
  })
  test("uptime percentages match the data view when raw formatting changes", () => {
    const dom = renderPlot({type:"uptime",label:"Availability",data:[{id:"a",label:"A",samples:[{id:"d1",label:"Day 1",status:"warning",availability:99.2}]}]}, {format:currency})
    expect(dom.querySelector('[data-slot="chart-uptime"]')?.textContent).toContain('99.2%')
    expect(dom.querySelector('[data-slot="chart-uptime"]')?.textContent).not.toContain('$99.2%')
  })
  test("timeline status text uses its own family semantics", () => {
    const dom = renderPlot({type:"timeline",label:"Schedule",data:[{id:"build",label:"Build",start:0,end:10,status:"success"}],range:[0,20]})
    expect(dom.textContent).toContain('On track')
    expect(dom.textContent).not.toContain('Operational')
  })
  test("numeric bars do not overlap when observation intervals vary", () => {
    const dom = renderPlot({type:"bar",label:"Irregular observations",xScale:"linear",series:[{id:"value",label:"Value"}],data:[0,1,100].map((x,index)=>({id:String(index),label:String(x),x,values:{value:10}}))})
    const bars = [...dom.querySelectorAll('[data-chart-series="value"] rect')]
    const firstEnd = Number(bars[0].getAttribute('x')) + Number(bars[0].getAttribute('width'))
    expect(firstEnd).toBeLessThanOrEqual(Number(bars[1].getAttribute('x')))
    expect(Number(bars[0].getAttribute('width'))).toBeGreaterThan(0)
  })
  test("finite extreme values and timeline ranges retain finite geometry", () => {
    const rows = [-1e308, 1e308].map((value,index)=>({id:String(index),label:String(index),values:{value}}))
    const line = renderPlot({type:"line",label:"Extreme observations",series:[{id:"value",label:"Value"}],data:rows,domain:[-1e308,1e308]})
    const timeline = renderPlot({type:"timeline",label:"Extreme range",range:[1e308,1.7e308],data:[{id:"a",label:"A",start:1e308,end:1.7e308}]})
    const constant = renderPlot({type:"line",label:"Maximum observation",series:[{id:"value",label:"Value"}],data:[{id:"a",label:"A",values:{value:Number.MAX_VALUE}}]})
    for (const dom of [line,timeline,constant]) expect(dom.innerHTML).not.toMatch(/NaN|Infinity/)
    expect(scaleLinear(0,[-1e308,1e308],[0,100])).toBe(50)
    expect(scaleLinear(1e308,[-1e308,1e308],[0,100])).toBe(100)
  })
})
const plotRows = [
  { id: "r1", label: "First", values: { a: 5, b: 3 } },
  { id: "r2", label: "Second", values: { a: 9, b: 4 } }
]
const plotItems = [
  { id: "a", label: "One", value: 12 },
  { id: "b", label: "Two", value: 8 }
]
function renderPlot(chart: ChartProps, overrides: Partial<ChartPlotProps> = {}) {
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(
    createElement(ChartPlot, {
      chart,
      width: 350,
      height: 256,
      uid: "test",
      hidden: new Set<string>(),
      active: null,
      onInspect() {},
      format: (value) => String(value),
      labels: plotLabels,
      ...overrides
    })
  )
  return node
}

describe("chart plotting geometry", () => {
  for (const type of ["line", "area", "sparkline"] as const)
    test(`${type} draws finite final geometry with a pixel-sized viewBox`, () => {
      const dom = renderPlot({ type, label: type, data: plotRows, series: plotSeries })
      expect(dom.innerHTML).not.toMatch(/NaN|Infinity/)
      expect(dom.querySelector("svg")?.getAttribute("viewBox")).toBe("0 0 350 256")
      expect(dom.querySelectorAll('[data-slot="chart-mark"]')).toHaveLength(4)
      expect(dom.querySelector("animate")).toBeNull()
      expect(dom.querySelector('[data-chart-series="b"] path[stroke-dasharray="6 4"]')).not.toBeNull()
    })

  for (const orientation of ["vertical", "horizontal"] as const)
    for (const layout of ["grouped", "stacked", "percentage"] as const)
      test(`${orientation}/${layout} bars have finite nonnegative rectangles`, () => {
        const dom = renderPlot({
          type: "bar",
          label: "Bars",
          data: plotRows,
          series: plotSeries,
          orientation,
          layout
        })
        const marks = [...dom.querySelectorAll<SVGRectElement>('[data-slot="chart-mark"]')]
        expect(marks).toHaveLength(4)
        for (const mark of marks) {
          expect(Number(mark.getAttribute("width"))).toBeGreaterThan(0)
          expect(Number(mark.getAttribute("height"))).toBeGreaterThan(0)
          expect(mark.getAttribute("stroke")).toBe("none")
          if (layout === "grouped") expect(mark.getAttribute("style")).toContain("rx:var(--radius-inner)")
          else {
            expect(mark.style.getPropertyValue("rx")).toBe("")
            const clipId = mark.getAttribute("clip-path")?.slice(5, -1)
            const clip = dom.querySelector(`[id="${clipId}"] rect`) as SVGRectElement | null
            expect(clip?.getAttribute("style")).toContain("rx:var(--radius-inner)")
          }
        }
      })

  test("negative stacked horizontal bars occupy the opposite side of their zero baseline", () => {
    const dom = renderPlot({
      type: "bar",
      label: "Signed",
      data: [{ id: "r", label: "Row", values: { a: 10, b: -10 } }],
      series: plotSeries,
      orientation: "horizontal",
      layout: "stacked",
      axes: false
    })
    const [positive, negative] = [...dom.querySelectorAll<SVGRectElement>('[data-slot="chart-mark"]')]
    expect(Number(positive.getAttribute("x"))).toBe(
      Number(negative.getAttribute("x")) + Number(negative.getAttribute("width"))
    )
  })

  test("hidden series retain their original chart role and inspection index", () => {
    const dom = renderPlot(
      { type: "line", label: "Hidden", data: plotRows, series: plotSeries },
      { hidden: new Set(["a"]) }
    )
    expect(dom.querySelector('[data-chart-series="a"]')).toBeNull()
    const point = dom.querySelector('[data-slot="chart-mark"]')
    expect(point?.getAttribute("data-series")).toBe("1")
    expect(point?.getAttribute("fill")).toBe("var(--color-chart-2)")
  })

  test("missing special object-key series never reads inherited properties", () => {
    const dom = renderPlot({
      type: "line",
      label: "Missing",
      data: [{ id: "r", label: "Row", values: {} }],
      series: [{ id: "toString", label: "Missing" }]
    })
    expect(dom.querySelector('[data-slot="chart-mark"]')).toBeNull()
    expect(dom.innerHTML).not.toMatch(/NaN|Infinity/)
  })

  test("stacked areas split the entire stack at an unobserved row", () => {
    const dom = renderPlot({
      type: "area",
      label: "Gap",
      stack: "normal",
      data: [plotRows[0], { id: "gap", label: "Gap", values: { a: null, b: 5 } }, plotRows[1]],
      series: plotSeries
    })
    expect(dom.querySelectorAll('[data-slot="chart-mark"][data-row="1"]')).toHaveLength(0)
    expect(dom.querySelectorAll('[data-chart-series="a"] > g')).toHaveLength(2)
  })

  test("percentage zero rows draw an explicit label without a segment", () => {
    const dom = renderPlot({
      type: "bar",
      label: "Zero",
      layout: "percentage",
      data: [{ id: "zero", label: "Zero", values: { a: 0, b: 0 } }],
      series: plotSeries
    })
    expect(dom.textContent).toContain("Zero total")
    expect(dom.querySelectorAll('[data-slot="chart-mark"]')).toHaveLength(0)
  })

  for (const type of ["composition", "donut", "funnel"] as const)
    test(`${type} keeps amounts and labels outside colored marks`, () => {
      const dom = renderPlot({ type, label: type, data: plotItems })
      expect(dom.textContent).toContain("One")
      expect(dom.textContent).toContain("12")
      expect(dom.querySelectorAll('[data-slot="chart-mark"]')).not.toHaveLength(0)
      expect(dom.innerHTML).not.toMatch(/NaN|Infinity/)
      expect(dom.querySelector("text[fill^='var(--color-chart']")).toBeNull()
    })

  test("zero-total parts draw a message with no fabricated ring", () => {
    const dom = renderPlot({ type: "donut", label: "Zero", data: [{ id: "zero", label: "Zero", value: 0 }] })
    expect(dom.textContent).toBe("Zero total")
    expect(dom.querySelector("svg")).toBeNull()
  })

  test("Other uses neutral styling without consuming a colored palette slot", () => {
    const dom = renderPlot({
      type: "composition",
      label: "Other",
      data: [{ id: "other", label: "Other", value: 1, role: "other" }, ...plotItems]
    })
    const marks = [...dom.querySelectorAll('svg [data-slot="chart-mark"]')]
    expect(marks.map((mark) => mark.getAttribute("fill"))).toEqual([
      "url(#test-hatch-data)",
      "var(--color-chart-1)",
      "var(--color-chart-2)"
    ])
  })

  test("five parts get distinct fill patterns with unique instance ids", () => {
    const dom = renderPlot(
      {
        type: "donut",
        label: "Patterns",
        data: Array.from({ length: 5 }, (_, index) => ({ id: String(index), label: String(index), value: 1 }))
      },
      { uid: "second" }
    )
    expect(dom.querySelector('path[data-row="4"]')?.getAttribute("fill")).toBe("url(#second-pattern-4)")
    expect(dom.querySelector("#second-pattern-4")).not.toBeNull()
  })

  test("timeline retains milestone geometry and omits out-of-range visual markers", () => {
    const dom = renderPlot({
      type: "timeline",
      label: "Timeline",
      range: [0, 10],
      data: [{ id: "m", label: "Milestone", start: 4, end: 4, status: "warning" }],
      marker: { value: 11, label: "After" }
    })
    expect(dom.querySelector('[data-slot="chart-mark"] path')).not.toBeNull()
    expect(dom.querySelector('[data-slot="chart-timeline-marker"]')).toBeNull()
    expect(dom.textContent).toContain("At risk")
  })

  test("cohort exposes semantic rows, bucket ranges and separate neutral value labels", () => {
    const dom = renderPlot({
      type: "cohort",
      label: "Cohorts",
      columns: [
        { id: "w0", label: "Week 0" },
        { id: "w1", label: "Week 1" }
      ],
      data: [{ id: "r", label: "October", size: 120, values: [20, null] }]
    })
    expect(dom.querySelector('th[scope="row"]')?.textContent).toBe("October120")
    expect(
      dom
        .querySelector('[data-slot="chart-mark"][data-series="0"] [data-bucket]')
        ?.getAttribute("data-bucket")
    ).toBe("1")
    expect(dom.querySelector('[data-slot="chart-mark"][data-series="1"]')?.textContent).toBe("-")
    expect(dom.querySelector('[data-slot="chart-mark"][data-series="1"]')?.getAttribute("aria-label")).toBe("Unobserved")
    expect(dom.querySelector('[data-slot="chart-density-legend"]')?.textContent).toContain("80%–100%")
  })

  test("90-period uptime strips scroll at readable cell width and state coverage", () => {
    const samples = Array.from({ length: 90 }, (_, index) => ({
      id: String(index),
      label: `Day ${index}`,
      status: index === 0 ? ("unknown" as const) : ("success" as const),
      availability: index === 0 ? null : 90
    }))
    const dom = renderPlot({ type: "uptime", label: "Uptime", data: [{ id: "api", label: "API", samples }] })
    expect(dom.querySelectorAll('[data-slot="chart-mark"]')).toHaveLength(90)
    expect(Number(dom.querySelector("svg")?.getAttribute("width"))).toBeGreaterThanOrEqual(720)
    expect(dom.textContent).toContain("90%Coverage: 89 / 90")
    const unknown = dom.querySelector('[data-row="0"][data-series="0"]')
    expect(unknown?.getAttribute("fill")).toBe("url(#test-hatch)")
    expect(unknown?.getAttribute("stroke")).toBe("var(--color-border)")
    expect(unknown?.getAttribute("stroke-dasharray")).toBeNull()
    expect(dom.querySelector('[data-row="0"][data-series="1"]')?.getAttribute("fill")).toBe("var(--color-success)")
    const cell = dom.querySelector('[data-row="0"][data-series="1"]')
    expect(cell?.getAttribute("width")).toBe(cell?.getAttribute("height"))
    expect(Number(cell?.getAttribute("width"))).toBeGreaterThanOrEqual(11)
    expect([...dom.querySelectorAll("pattern")].map((pattern) => pattern.id)).toEqual(["test-hatch", "test-hatch-inspect", "test-hatch-data"])
  })
})


describe("dense numeric bar groups", () => {
  test.each(["horizontal", "vertical"] as const)("%s grouped bars keep a positive breadth for irregular x", orientation => {
    const dom = renderPlot({ type: "bar", label: "Irregular groups", orientation, xScale: "linear", data: [0,1,100].map((x,index)=>({id:String(index),label:String(x),x,values:{a:3,b:5}})), series:[{id:"a",label:"A"},{id:"b",label:"B"}] })
    for (const mark of dom.querySelectorAll('rect[data-slot="chart-mark"]')) expect(Number(mark.getAttribute(orientation === "horizontal" ? "height" : "width"))).toBeGreaterThan(0)
  })
})


test("comparison lines retain distinct series cues across the palette", () => {
  const cues = Array.from({ length: 8 }, (_, index) => seriesDash(index, true))
  expect(new Set(cues).size).toBe(8)
  expect(cues.every(Boolean)).toBe(true)
})


describe("chart visual contracts", () => {
  test("isolated observations remain visible between missing rows", () => {
    const dom = renderPlot({type:"line",label:"Sparse",series:[{id:"a",label:"A"}],data:[
      {id:"one",label:"One",values:{a:null}}, {id:"two",label:"Two",values:{a:5}}, {id:"three",label:"Three",values:{a:null}},
    ]})
    expect(dom.querySelector('circle[data-slot="chart-mark"][data-row="1"]')?.getAttribute('r')).toBe('4')
  })

  test("area fills fade from a stronger series tint to the surface with solid stops and no alpha", () => {
    const dom = renderPlot({type:"area",label:"Area",data:plotRows,series:plotSeries})
    const stops = [...dom.querySelectorAll('[id="test-area-0"] stop')]
    expect(stops.map(stop => stop.getAttribute("stop-color"))).toEqual(["var(--color-background-chart-strong-1)", "var(--color-background-surface)"])
    for (const stop of stops) { expect(stop.getAttribute("stop-opacity")).toBeNull(); expect(stop.getAttribute("style")).toBeNull() }
    expect(dom.querySelector('pattern:not([id$="hatch"]):not([id$="hatch-inspect"]):not([id$="hatch-data"])')).toBeNull()
    expect(dom.querySelector('path[fill="url(#test-area-0)"]')).not.toBeNull()
    expect([...dom.querySelectorAll('circle[data-slot="chart-mark"]')].every(mark=>mark.getAttribute('r')==='0')).toBe(true)
  })
  test("series paths have no backing contour and visible markers use a white ring with a small shadow", () => {
    const dense = Array.from({length:5},(_,i)=>({id:String(i),label:String(i)}))
    const dom = renderPlot({type:"line",label:"Five",series:dense,data:[{id:"one",label:"One",values:Object.fromEntries(dense.map((series,i)=>[series.id,i]))},{id:"two",label:"Two",values:Object.fromEntries(dense.map((series,i)=>[series.id,i+1]))}]}, {active:{row:0,series:0}})
    for (const series of dense) expect(dom.querySelectorAll(`[data-chart-series="${series.id}"] path`)).toHaveLength(1)
    expect(dom.querySelector('[data-chart-series="4"] path')?.getAttribute('stroke')).toBe('var(--color-chart-5)')
    for (const marker of dom.querySelectorAll('circle[data-row="0"]')) {
      expect(marker.getAttribute('stroke')).toBe('var(--color-border-chart-marker)')
      expect(marker.getAttribute('stroke-width')).toBe('2')
      expect(marker.classList.contains('drop-shadow-low')).toBe(true)
    }
  })
  test("normal series use solid strokes while dense series and comparisons remain distinguishable", () => {
    expect(seriesDash(1)).toBeUndefined()
    expect(seriesDash(1,true)).toBe('6 4')
    expect(seriesDash(1,false,true)).toBe('7 4')
  })
  test.each(['line', 'area', 'sparkline'] as const)("%s endpoint rings and shadows stay outside the data path clip", type => {
    const dom = renderPlot({type,label:'Endpoints',series:[{id:'a',label:'A'}],domain:[0,10],data:[
      {id:'one',label:'One',values:{a:0}}, {id:'two',label:'Two',values:{a:10}}
    ]}, {active:{row:0,series:0}})
    for (const marker of dom.querySelectorAll('circle')) expect(marker.closest('[clip-path]')).toBeNull()
    expect(dom.querySelector('[data-chart-series="a"] path')?.closest('[clip-path]')).not.toBeNull()
  })
  test("points outside an explicit domain do not escape the plot", () => {
    const dom = renderPlot({type:'line',label:'Bounded',series:[{id:'a',label:'A'}],domain:[0,10],data:[
      {id:'one',label:'One',values:{a:-1}}, {id:'two',label:'Two',values:{a:11}}
    ]}, {active:{row:0,series:0}})
    expect(dom.querySelectorAll('circle')).toHaveLength(0)
  })
  test("composition parts are 14px pills split by a 4px gap, with no outline", () => {
    const dom = renderPlot({type:'composition',label:'Mix',data:plotItems})
    const marks = [...dom.querySelectorAll('rect[data-slot="chart-mark"]')]
    expect(dom.querySelector('clipPath')).toBeNull()
    expect(marks.every(mark=>mark.getAttribute('rx')==='7' && mark.getAttribute('height')==='14' && mark.getAttribute('stroke')==='none')).toBe(true)
    expect(Number(marks[1].getAttribute('x')) - Number(marks[0].getAttribute('x')) - Number(marks[0].getAttribute('width'))).toBeCloseTo(4)
  })
  test("horizontal funnel stages share an origin and the first-stage ratio, with the last stage in accent", () => {
    const dom = renderPlot({type:'funnel',label:'Funnel',orientation:'horizontal',data:plotItems})
    const bars = [...dom.querySelectorAll<SVGRectElement>('[data-slot="chart-funnel"] [data-slot="chart-funnel-bar"]')]
    expect(bars).toHaveLength(2)
    expect(bars[0].getAttribute('x')).toBe(bars[1].getAttribute('x'))
    expect(Number(bars[1].getAttribute('width'))/Number(bars[0].getAttribute('width'))).toBeCloseTo(plotItems[1].value/plotItems[0].value)
    expect(bars.map(bar=>bar.getAttribute('fill'))).toEqual(['var(--color-border)','var(--color-accent)'])
    expect(dom.querySelectorAll('[data-slot="chart-track"]')).toHaveLength(2)
  })
  test("vertical funnel keeps the kept amount at the bottom with the hatched loss above it and a conversion chip between columns", () => {
    const dom = renderPlot({type:'funnel',label:'Funnel',data:plotItems})
    const bars = [...dom.querySelectorAll<SVGRectElement>('[data-slot="chart-funnel-bar"]')]
    expect(bars).toHaveLength(2)
    expect(Number(bars[1].getAttribute('height'))/Number(bars[0].getAttribute('height'))).toBeCloseTo(plotItems[1].value/plotItems[0].value)
    expect(Number(bars[0].getAttribute('y'))+Number(bars[0].getAttribute('height'))).toBeCloseTo(Number(bars[1].getAttribute('y'))+Number(bars[1].getAttribute('height')))
    const lost = dom.querySelector('[data-slot="chart-funnel-lost"]')
    expect(lost?.getAttribute('fill')).toBe('url(#test-hatch-data)')
    expect(lost?.getAttribute('stroke')).toBeNull()
    expect(Number(lost?.getAttribute('y'))+Number(lost?.getAttribute('height'))).toBeCloseTo(Number(bars[1].getAttribute('y')))
    expect(bars.map(bar=>bar.getAttribute('fill'))).toEqual(['var(--color-border)','var(--color-accent)'])
    expect(dom.querySelectorAll('[data-slot="chart-funnel-conversion"]')).toHaveLength(1)
  })
})

test("activity calendar plot labels weekdays and steps through a five-level ink ramp", () => {
  const dom = renderPlot({
    type: "activity", label: "events in the last year", weekStartsOn: 1, data: [
      { id: "mon", label: "Oct 12", date: "2026-10-12", value: 0 },
      { id: "tue", label: "Oct 13", date: "2026-10-13", value: 1 },
      { id: "wed", label: "Oct 14", date: "2026-10-14", value: 4 },
      { id: "thu", label: "Oct 15", date: "2026-10-15", value: null },
    ],
  })
  expect(dom.querySelector('[data-slot="chart-activity-legend"]')?.textContent).toContain("Less")
  expect(dom.textContent).toContain("More")
  expect(dom.textContent).toContain("Mon")
  expect(dom.textContent).toContain("Oct")
  const quiet = dom.querySelector('[data-level="0"]')
  const strong = dom.querySelector('[data-level="4"]')
  expect(quiet?.getAttribute("fill")).toBe("var(--color-border)")
  expect(strong?.getAttribute("fill")).toBe("var(--color-accent)")
  expect(strong?.getAttribute("fill-opacity")).toBeNull()
  expect(Number(strong?.getAttribute("width"))).toBe(Number(strong?.getAttribute("height")))
  expect(dom.querySelector('[data-level="missing"]')?.getAttribute("fill")).toBe("url(#test-hatch)")
  expect(dom.querySelector('[data-level="missing"]')?.getAttribute("stroke")).toBe("var(--color-border)")
  expect(dom.querySelector('[data-row="0"][data-series="0"]')?.getAttribute("data-level")).toBe("0")
})

test("hovering a bar group draws a muted panel around the whole group, drawn before the hatched tracks", () => {
  const dom = renderPlot({ type: "bar", label: "Bars", data: plotRows, series: plotSeries }, { active: { row: 1, series: 0 } })
  const band = dom.querySelector('[data-slot="chart-inspection-band"]')
  expect(band?.getAttribute("fill")).toBe("var(--color-background-sunken)")
  const tracks = [...dom.querySelectorAll('[data-slot="chart-track"] rect')].map(rect => Number(rect.getAttribute("x")))
  const x = Number(band?.getAttribute("x")), end = x + Number(band?.getAttribute("width"))
  const group = tracks.filter(left => left > x && left < end)
  expect(new Set(group).size).toBe(plotSeries.length)
  expect(band!.compareDocumentPosition(dom.querySelector('[data-slot="chart-tracks"]')!) & 4).toBeTruthy()
})

test("a hatched Other part carries the 1px border, in the composition and the donut", () => {
  for (const type of ["composition", "donut"] as const) {
    const dom = renderPlot({ type, label: "Other", data: [{ id: "other", label: "Other", value: 1, role: "other" }, ...plotItems] })
    const other = dom.querySelector('svg [data-slot="chart-mark"]')
    expect(other?.getAttribute("fill")).toBe("url(#test-hatch-data)")
    expect(other?.getAttribute("stroke")).toBe("var(--color-border)")
    expect(other?.getAttribute("stroke-width")).toBe("1")
    expect(dom.querySelectorAll('svg [data-slot="chart-mark"]')[1]?.getAttribute("stroke")).toBe("none")
  }
})
