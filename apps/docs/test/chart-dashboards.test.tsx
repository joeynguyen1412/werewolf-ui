// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"
import { ChartDashboards, type ChartDashboardName } from "@/components/chart-dashboards"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const dashboards: ChartDashboardName[] = ["activity","audience","business","conversion","assets","delivery","operations"]

describe("Chart dashboard examples", () => {
  test.each(dashboards)("%s renders real plots, metrics and coherent sample values", dashboard => {
    const el = document.createElement("div")
    el.innerHTML = renderToStaticMarkup(<ChartDashboards dashboard={dashboard} />)
    expect(el.querySelector('[data-slot="chart-dashboard"]')?.getAttribute('data-dashboard')).toBe(dashboard)
    expect(el.querySelectorAll('[data-slot="chart"]').length).toBeGreaterThan(3)
    expect(el.querySelectorAll('[data-slot="data-trend"]').length).toBeGreaterThan(0)
    expect(el.querySelector('[data-slot="chart-invalid"]')).toBeNull()
    expect(el.innerHTML).not.toMatch(/NaN|Infinity/)
    expect(el.textContent).toContain('illustrative')
  })
  test("sorting changes the order while preserving each row's trend", async () => {
    const el = document.createElement("div"); document.body.append(el)
    const root = createRoot(el)
    try {
      await act(async () => root.render(<ChartDashboards dashboard="activity" />))
      const rows = () => [...el.querySelectorAll<HTMLElement>('[data-item]')]
      const trends = () => Object.fromEntries(rows().map(row => [row.dataset.item,row.querySelector('[data-slot="data-trend"]')?.getAttribute('data-trend')]))
      const beforeOrder = rows().map(row => row.dataset.item)
      const beforeTrends = trends()
      const button = [...el.querySelectorAll<HTMLButtonElement>('button')].find(button=>button.textContent?.startsWith('Amount'))
      expect(button).toBeTruthy()
      await act(async () => button?.click())
      expect(rows().map(row=>row.dataset.item)).toEqual(beforeOrder.toReversed())
      expect(trends()).toEqual(beforeTrends)
    } finally { await act(async () => root.unmount()); el.remove() }
  })
  test("latency percentiles increase by percentile while request quantities stay independent", () => {
    const el = document.createElement("div")
    el.innerHTML = renderToStaticMarkup(<ChartDashboards dashboard="operations" />)
    const latency = [...el.querySelectorAll('figure')].find(figure=>figure.querySelector('figcaption')?.textContent==='p50, p95 and p99 latency')
    expect(latency).toBeTruthy()
    for (const row of latency?.querySelectorAll('tbody tr') ?? []) {
      const values = [...row.querySelectorAll('td')].map(td=>Number.parseFloat(td.textContent ?? ''))
      expect(values[0]).toBeLessThanOrEqual(values[1]); expect(values[1]).toBeLessThanOrEqual(values[2])
      expect(row.textContent).toContain('ms')
    }
    const metric = el.querySelector('[data-slot="data-trend-label"]')
    expect(metric?.textContent).toBe('Requests served')
  })
})
