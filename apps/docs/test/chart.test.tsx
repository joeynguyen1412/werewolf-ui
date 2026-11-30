// @vitest-environment jsdom
import { act, type ReactElement } from "react"
import { createRoot, hydrateRoot } from "react-dom/client"
import { renderToStaticMarkup, renderToString } from "react-dom/server"
import { afterEach, describe, expect, test, vi } from "vitest"

import { chartTooltipPosition } from "@/registry/werewolf/lib/chart/interaction"
import { Chart, type ChartProps } from "@/registry/werewolf/ui/chart"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import chartSpecJson from "@/specs/chart.spec.json"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const series = [{ id: "visits", label: "Visits" }, { id: "returns", label: "Returns", comparison: true }]
const data = [
  { id: "one", label: "Day one", values: { visits: 10, returns: 5 } },
  { id: "two", label: "Day two", values: { visits: 20, returns: null } },
  { id: "three", label: "Day three", values: { visits: 15, returns: 8 } },
]
const base = { label: "Activity", type: "line" as const, data, series }
const render = (node: ReactElement) => { const el = document.createElement("div"); el.innerHTML = renderToStaticMarkup(node); return el }
const mount = async (props: ChartProps) => {
  const el = document.createElement("div"); document.body.append(el)
  const root = createRoot(el)
  await act(async () => root.render(<Chart {...props} />))
  return { el, root, rerender: async (next: ChartProps) => act(async () => root.render(<Chart {...next} />)), cleanup: async () => { await act(async () => root.unmount()); el.remove() } }
}
const key = async (el: Element, value: string) => act(async () => { el.dispatchEvent(new KeyboardEvent("keydown", { key: value, bubbles: true })) })
afterEach(() => vi.unstubAllGlobals())

describe("Chart figure", () => {
  test("every spec token binding appears on its rendered part", () => {
    const el = render(<Chart {...base} pending />)
    for (const binding of bindingsFor(chartSpecJson as ComponentSpec, {})) {
      const part = el.querySelector(binding.part === "root" ? "figure" : `[data-slot="chart-${binding.part}"]`)
      expect(part?.classList.contains(binding.className), `${binding.part}.${binding.property}: ${binding.token}`).toBe(true)
    }
  })
  test("keeps its name, raw values, null meaning and table available during server rendering", () => {
    const el = render(<Chart {...base} description="Illustrative weekly traffic" />)
    expect(el.querySelector('figure')?.getAttribute('data-slot')).toBe('chart')
    expect(el.textContent).toContain('Activity')
    expect(el.textContent).toContain('Illustrative weekly traffic')
    expect(el.querySelectorAll('thead th').length).toBeGreaterThanOrEqual(3)
    expect(el.querySelector('tbody')?.textContent).toContain('Day two')
    expect(el.querySelector('tbody')?.textContent).toContain('Missing')
    expect(el.querySelector('[data-slot="chart-surface"]')?.getAttribute('tabindex')).toBe('0')
  })
  test("preserves native figure attributes without leaking visualization props", () => {
    const el = render(<Chart {...base} id="activity" dir="rtl" className="gap-lg" />)
    const figure = el.querySelector('#activity')
    expect(figure?.classList.contains('gap-lg')).toBe(true)
    expect(figure?.getAttribute('dir')).toBe('rtl')
    expect(figure?.hasAttribute('series')).toBe(false)
    expect(figure?.hasAttribute('hiddenSeries')).toBe(false)
  })
  test("retains old rows while pending and marks only the plot with its dim state", () => {
    const el = render(<Chart {...base} pending />)
    expect(el.querySelector('figure')?.getAttribute('aria-busy')).toBe('true')
    expect(el.querySelector('[data-slot="chart-plot"]')?.getAttribute('data-pending')).toBe('true')
    expect(el.querySelector('tbody')?.textContent).toContain('Day three')
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Updating data')
  })
  test("rejects invalid measurements without throwing or emitting invalid geometry", () => {
    const el = render(<Chart {...base} data={[{ id: 'bad', label: 'Bad', values: { visits: Infinity } }]} />)
    expect(el.textContent).toContain('Invalid')
    expect(el.querySelector('svg')).toBeNull()
    expect(el.textContent).not.toContain('Infinity')
  })
  test("renders a distinct empty message", () => {
    const el = render(<Chart {...base} data={[]} labels={{ empty: 'No observations' }} />)
    expect(el.textContent).toContain('No observations')
    expect(el.querySelector('[data-slot="chart-surface"]')).toBeNull()
  })
  test("describes reference positions even when the timeline marker is outside its range", () => {
    const el = render(<Chart type="timeline" label="Schedule" range={[0,20]} marker={{value:30,label:"Checkpoint"}} data={[{id:'a',label:'Build',start:0,end:10}]} />)
    const figure = el.querySelector('figure')
    const id = figure?.getAttribute('aria-describedby')
    expect(id).toBeTruthy()
    expect(el.querySelector(`#${id}`)?.textContent).toContain('Checkpoint: 30')
  })
  test("keeps sparklines out of the tab order with hidden-but-readable data by default", () => {
    const el = render(<Chart {...base} type="sparkline" series={[series[0]]} />)
    expect(el.querySelector('[data-slot="chart-surface"]')?.hasAttribute('tabindex')).toBe(false)
    expect(el.querySelector('table')).not.toBeNull()
    expect(el.querySelectorAll('button')).toHaveLength(0)
  })
  test("separate instances have unique label and pattern identities", () => {
    const el = render(<><Chart {...base} /><Chart {...base} /></>)
    const ids = [...el.querySelectorAll('[id]')].map(e => e.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe("Chart inspection and controls", () => {
  test("keyboard arrows inspect rows/series, Home/End bound movement, Escape dismisses", async () => {
    const m = await mount(base)
    try {
      const surface = m.el.querySelector('[data-slot="chart-surface"]')
      expect(surface).not.toBeNull(); if (!surface) return
      await act(async () => (surface as HTMLElement).focus())
      await key(surface, 'ArrowRight')
      expect(m.el.querySelector('[data-slot="chart-tooltip"]')?.textContent).toContain('Day two')
      await key(surface, 'ArrowDown')
      expect(m.el.querySelector('[data-slot="chart-announcement"]')?.textContent).toContain('Returns')
      await key(surface, 'End')
      expect(m.el.querySelector('[data-slot="chart-tooltip"]')?.textContent).toContain('Day three')
      await key(surface, 'Home')
      expect(m.el.querySelector('[data-slot="chart-tooltip"]')?.textContent).toContain('Day one')
      await key(surface, 'Escape')
      expect(m.el.querySelector('[role="tooltip"]')).toBeNull()
      expect(m.el.querySelector('[data-slot="chart-tooltip"]')?.getAttribute('data-state')).toBe('closed')
      expect(document.activeElement).toBe(surface)
    } finally { await m.cleanup() }
  })
  test("legend state uses stable ids and lets every series be restored", async () => {
    const m = await mount(base)
    try {
      const buttons = [...m.el.querySelectorAll<HTMLButtonElement>('[data-slot="chart-legend"] button')]
      expect(buttons).toHaveLength(2)
      await act(async () => buttons.forEach(b => b.click()))
      expect(m.el.textContent).toContain('No visible series')
      expect(buttons.map(b => b.getAttribute('aria-pressed'))).toEqual(['false','false'])
      await act(async () => buttons[0].click())
      expect(buttons[0].getAttribute('aria-pressed')).toBe('true')
      expect(m.el.textContent).not.toContain('No visible series')
    } finally { await m.cleanup() }
  })
  test("controlled legend changes emit ids without taking ownership", async () => {
    const onHiddenSeriesChange = vi.fn()
    const m = await mount({ ...base, hiddenSeries: [], onHiddenSeriesChange })
    try {
      const button = m.el.querySelector<HTMLButtonElement>('[data-slot="chart-legend"] button')
      await act(async () => button?.click())
      expect(onHiddenSeriesChange).toHaveBeenCalledWith(['visits'])
      expect(button?.getAttribute('aria-pressed')).toBe('true')
    } finally { await m.cleanup() }
  })
  test("draws no data toggle by default and keeps the table for screen readers", async () => {
    const m = await mount(base)
    try {
      expect(m.el.querySelector('[data-slot="chart-data-toggle"]')).toBeNull()
      const data = m.el.querySelector('[data-slot="chart-data"]')
      expect(data?.className).toContain('sr-only')
      expect(data?.querySelectorAll('tbody tr').length).toBe(base.data.length)
    } finally { await m.cleanup() }
  })
  test("data toggle opens and closes a named region when table is toggle", async () => {
    const m = await mount({ ...base, table: 'toggle' })
    try {
      const button = m.el.querySelector<HTMLButtonElement>('[data-slot="chart-data-toggle"]')
      expect(button?.textContent).toContain('View data')
      await act(async () => button?.click())
      expect(button?.getAttribute('aria-expanded')).toBe('true')
      expect(button?.textContent).toContain('Hide data')
      await act(async () => button?.click())
      expect(button?.getAttribute('aria-expanded')).toBe('false')
    } finally { await m.cleanup() }
  })
  test("cohort arrows walk both axes and expose unobserved cells", async () => {
    const m = await mount({ type: 'cohort', label:'Retention', columns:[{id:'w0',label:'Week 0'},{id:'w1',label:'Week 1'}], data:[{id:'a',label:'First cohort',size:20,values:[100,50]},{id:'b',label:'Next cohort',size:30,values:[100,null]}] })
    try {
      const surface = m.el.querySelector('[data-slot="chart-surface"]'); if (!surface) throw new Error('No matrix surface')
      await act(async () => (surface as HTMLElement).focus())
      await key(surface,'ArrowRight'); await key(surface,'ArrowDown')
      const text = m.el.querySelector('[data-slot="chart-tooltip"]')?.textContent
      expect(text).toContain('Next cohort'); expect(text).toContain('Week 1'); expect(text).toContain('Not yet observed')
    } finally { await m.cleanup() }
  })
  test("resize observer disconnects on unmount", async () => {
    const disconnect = vi.fn()
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect = disconnect })
    const m = await mount(base); await m.cleanup()
    expect(disconnect).toHaveBeenCalledOnce()
  })
})

const parts = [{ id: 'first', label: 'First', value: 60 }, { id: 'second', label: 'Second', value: 40 }]
const families: ChartProps[] = [
  base,
  { ...base, type:'area', stack:'none' },
  { ...base, type:'area', stack:'normal' },
  { ...base, type:'sparkline', series:[series[0]] },
  { ...base, type:'bar', orientation:'vertical', layout:'grouped' },
  { ...base, type:'bar', orientation:'horizontal', layout:'stacked' },
  { ...base, type:'bar', orientation:'vertical', layout:'percentage' },
  { type:'composition', label:'Composition', data:parts },
  { type:'donut', label:'Distribution', data:parts },
  { type:'funnel', label:'Conversion', data:parts },
  { type:'timeline', label:'Delivery', data:[{id:'build',label:'Build',start:0,end:10,status:'success'}], range:[0,20], marker:{value:12,label:'Current day'} },
  { type:'cohort', label:'Cohorts', columns:[{id:'w0',label:'Week 0'},{id:'w1',label:'Week 1'}], data:[{id:'a',label:'Group A',size:40,values:[100,null]}] },
  { type:'uptime', label:'Uptime', data:[{id:'api',label:'API',samples:[{id:'d1',label:'Day 1',status:'success',availability:100},{id:'d2',label:'Day 2',status:'unknown',availability:null}]}] },
]

describe('Chart family integration', () => {
  families.forEach((props,index) => {
    test(`renders ${props.type} variation ${index} with finite geometry and readable data`, () => {
      const el = render(<Chart {...props} />)
      expect(el.querySelector('[data-slot="chart-invalid"]')?.textContent).toBeUndefined()
      expect(el.querySelector('table')).not.toBeNull()
      expect(el.querySelector('tbody')?.textContent?.length).toBeGreaterThan(0)
      const coordinates = [...el.querySelectorAll('path,rect,circle,line')].flatMap(element =>
        ['d','x','y','cx','cy','x1','x2','y1','y2','width','height'].map(attr => element.getAttribute(attr) ?? ''))
      expect(coordinates.join(' ')).not.toMatch(/NaN|Infinity/)
    })
  })
  test('discriminates chart data contracts at compile time', () => {
    // @ts-expect-error timeline entries cannot become line rows
    const wrongData = <Chart type="line" label="Wrong" series={series} data={[{id:'build',label:'Build',start:0,end:10}]} />
    // @ts-expect-error direction styling remains DataTrend's responsibility
    const wrongTone = <Chart {...base} tone="danger" />
    expect(wrongData).toBeTruthy(); expect(wrongTone).toBeTruthy()
  })
})


describe("Chart server hydration", () => {
  test("uptime titles hydrate without recovering or replacing the server tree", async () => {
    const props: ChartProps = { type: "uptime", label: "Availability", data: [{ id: "api", label: "API", samples: [{ id: "one", label: "Monday", status: "success", availability: 100 }] }] }
    const el = document.createElement("div"); el.innerHTML = renderToString(<Chart {...props} />); document.body.append(el)
    const errors: unknown[] = []
    const serverFigure = el.querySelector("figure")
    let root: ReturnType<typeof hydrateRoot> | undefined
    try {
      await act(async () => { root = hydrateRoot(el, <Chart {...props} />, { onRecoverableError: error => errors.push(error) }) })
      expect(errors).toEqual([])
      expect(el.querySelector("figure")).toBe(serverFigure)
    } finally { await act(async () => root?.unmount()); el.remove() }
  })
})


test("inspection positions flip beside the mark and stay inside each plot edge", () => {
  const surface = document.createElement("div")
  const tooltip = document.createElement("div")
  const mark = document.createElement("div")
  mark.dataset.slot = "chart-mark"; mark.dataset.row = "0"; mark.dataset.series = "0"
  surface.append(mark)
  vi.spyOn(surface, "getBoundingClientRect").mockReturnValue(new DOMRect(100, 100, 300, 200))
  vi.spyOn(tooltip, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 120, 80))
  const point = vi.spyOn(mark, "getBoundingClientRect")
  point.mockReturnValue(new DOMRect(380, 280, 0, 0))
  expect(chartTooltipPosition(surface, tooltip, {row:0,series:0})).toEqual({left:144,top:120})
  point.mockReturnValue(new DOMRect(101, 101, 0, 0))
  expect(chartTooltipPosition(surface, tooltip, {row:0,series:0})).toEqual({left:17,top:0})
})

const pointEvent = async (target: Element, type: string, pointerType = 'mouse', x = 100, y = 100) => act(async () => {
  const event = new MouseEvent(type, {bubbles:true,clientX:x,clientY:y})
  Object.defineProperty(event,'pointerType',{value:pointerType})
  target.dispatchEvent(event)
})

describe('Chart pointer inspection regressions', () => {
  test('pointer movement clears keyboard framing while arrows and Escape retain keyboard focus', async () => {
    const m = await mount(base)
    try {
      const surface = m.el.querySelector<HTMLElement>('[data-slot="chart-surface"]')!
      const interaction = m.el.querySelector('[data-slot="chart-interaction"]')!
      await act(async () => surface.focus())
      expect(surface.hasAttribute('data-keyboard-focus')).toBe(true)
      await pointEvent(interaction,'pointermove')
      expect(surface.hasAttribute('data-keyboard-focus')).toBe(false)
      expect(m.el.querySelector('[role="tooltip"]')).not.toBeNull()
      await key(surface,'ArrowRight')
      expect(surface.hasAttribute('data-keyboard-focus')).toBe(true)
      await key(surface,'Escape')
      expect(surface.hasAttribute('data-keyboard-focus')).toBe(true)
      expect(m.el.querySelector('[role="tooltip"]')).toBeNull()
      await pointEvent(interaction,'pointermove','mouse',120,100)
      expect(surface.hasAttribute('data-keyboard-focus')).toBe(false)
    } finally { await m.cleanup() }
  })
  test.each(['grouped','stacked','percentage'] as const)('%s bars inspect the hit segment without a focus-colored border', async layout => {
    const m = await mount({...base,type:'bar',layout})
    try {
      const mark = m.el.querySelector('[data-slot="chart-mark"][data-row="0"][data-series="1"]')!
      const background = m.el.querySelector('[data-slot="chart-interaction"]')!
      expect(background.compareDocumentPosition(mark) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      await pointEvent(mark,'pointermove')
      expect(mark.getAttribute('stroke')).toBe('none')
      expect(m.el.querySelector('[role="tooltip"] [data-active]')?.textContent).toContain('Returns')
      await pointEvent(background,'pointermove','mouse',140,100)
      expect(m.el.querySelector('[role="tooltip"]')).toBeNull()
    } finally { await m.cleanup() }
  })
  test('touch pins the tapped datum while scrolling does not select another datum', async () => {
    const m = await mount({...base,type:'bar'})
    try {
      const marks = [...m.el.querySelectorAll('[data-slot="chart-mark"]')]
      await pointEvent(marks[0],'pointerdown','touch')
      expect(m.el.querySelector('[role="tooltip"]')?.textContent).toContain('Day one')
      await pointEvent(marks[1],'pointermove','touch',150,150)
      expect(m.el.querySelector('[role="tooltip"]')?.textContent).toContain('Day one')
      await pointEvent(marks[0],'pointerdown','touch')
      expect(m.el.querySelector('[role="tooltip"]')).toBeNull()
    } finally { await m.cleanup() }
  })
})


test('pointer anchors stay beside the pointer when the nearest series changes', () => {
  const surface = document.createElement('div'), tooltip = document.createElement('div')
  vi.spyOn(surface,'getBoundingClientRect').mockReturnValue(new DOMRect(100,100,300,200))
  vi.spyOn(tooltip,'getBoundingClientRect').mockReturnValue(new DOMRect(0,0,120,80))
  expect(chartTooltipPosition(surface,tooltip,{row:0,series:0},{x:80,y:90})).toEqual({left:96,top:50})
  expect(chartTooltipPosition(surface,tooltip,{row:0,series:1},{x:80,y:90})).toEqual({left:96,top:50})
})

test('line inspection shows every observed series marker in the hovered row', async () => {
  const m = await mount(base)
  try {
    await pointEvent(m.el.querySelector('[data-slot="chart-interaction"]')!,'pointermove','mouse',56,100)
    const markers = [...m.el.querySelectorAll('[data-slot="chart-mark"][data-row="0"]')]
    expect(markers).toHaveLength(2)
    expect(markers.map(mark=>mark.getAttribute('r'))).toEqual(['4','4'])
  } finally { await m.cleanup() }
})

test('a hidden inspected series cannot leave a tooltip attached to a missing mark', async () => {
  const m = await mount(base)
  try {
    await act(async () => m.el.querySelector<HTMLElement>('[data-slot="chart-surface"]')?.focus())
    expect(m.el.querySelector('[role="tooltip"]')).not.toBeNull()
    await m.rerender({...base,hiddenSeries:['visits']})
    expect(m.el.querySelector('[role="tooltip"]')).toBeNull()
  } finally { await m.cleanup() }
})


test.each(['gap','axis'])('a touch on an empty %s does not pin an empty inspection', async target => {
  const m = await mount({...base,type:'bar'})
  try {
    const empty = m.el.querySelector(target === 'gap' ? '[data-slot="chart-interaction"]' : '[data-slot="chart-svg"] text')!
    await pointEvent(empty,'pointerdown','touch')
    expect(m.el.querySelector('[role="tooltip"]')).toBeNull()
    await pointEvent(m.el.querySelector('[data-slot="chart-mark"]')!,'pointerdown','touch')
    expect(m.el.querySelector('[role="tooltip"]')?.textContent).toContain('Day one')
  } finally { await m.cleanup() }
})

test('row navigation resumes on a visible series after a controlled hide', async () => {
  const m = await mount(base)
  try {
    const surface = m.el.querySelector<HTMLElement>('[data-slot="chart-surface"]')!
    await act(async () => surface.focus())
    await m.rerender({...base,hiddenSeries:['visits']})
    await key(surface,'ArrowRight')
    expect(m.el.querySelector('[role="tooltip"]')?.textContent).toContain('Day two')
    expect(m.el.querySelector('[data-slot="chart-announcement"]')?.textContent).toContain('Returns')
  } finally { await m.cleanup() }
})

test("activity titles the figure with the sum of known days", () => {
  const el = render(<Chart type="activity" label="events in the last year" data={[
    { id: "a", label: "Oct 12", date: "2026-10-12", value: 2 },
    { id: "b", label: "Oct 13", date: "2026-10-13", value: null },
  ]} />)
  expect(el.querySelector("figcaption")?.textContent).toBe("2 events in the last year")
  expect(el.querySelector('[data-slot="chart-activity"]')).not.toBeNull()
  expect(el.textContent).toContain("Less")
  expect(el.textContent).toContain("More")
})
