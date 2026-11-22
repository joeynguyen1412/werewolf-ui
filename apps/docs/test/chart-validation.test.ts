import { readFileSync } from "node:fs"
import { describe, expect, test } from "vitest"
import { isCartesian, validateChart } from "@/registry/werewolf/lib/chart/model"
import type { ChartProps } from "@/registry/werewolf/lib/chart/types"

type Case = { name: string; expected: string; hidden: string[]; chart: Record<string, unknown> }

const file = new URL("../../../packages/core/test/fixtures/chart-validation.json", import.meta.url)
const cases: Case[] = JSON.parse(readFileSync(file, "utf8")).cases

const NON_FINITE: Record<string, number> = { NaN: Number.NaN, Infinity: Number.POSITIVE_INFINITY, "-Infinity": Number.NEGATIVE_INFINITY }
const revive = (value: unknown): unknown => {
  if (typeof value === "string" && Object.hasOwn(NON_FINITE, value)) return NON_FINITE[value]
  if (Array.isArray(value)) return value.map(revive)
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, revive(item)]))
  return value
}

// The same order the Chart uses: an error first, then no visible series, then no data, then a zero total.
function stateOf(chart: ChartProps, hidden: Set<string>): string {
  if (validateChart(chart)) return "invalid"
  if (isCartesian(chart)) {
    if (chart.series.every((series) => hidden.has(series.id))) return "allHidden"
    if (chart.data.length === 0 || chart.data.every((row) => chart.series.every((series) => row.values[series.id] == null))) return "empty"
    return "valid"
  }
  if (chart.data.length === 0) return "empty"
  return chart.data.reduce((sum, item) => sum + (item as { value: number }).value, 0) === 0 ? "zeroTotal" : "valid"
}

describe("chart validation vectors", () => {
  test.each(cases.map((item) => [item.name, item] as const))("%s", (_name, item) => {
    expect(stateOf(revive(item.chart) as ChartProps, new Set(item.hidden))).toBe(item.expected)
  })

  test("the vectors cover every state", () => {
    expect(new Set(cases.map((item) => item.expected))).toEqual(new Set(["valid", "invalid", "empty", "allHidden", "zeroTotal"]))
  })
})
