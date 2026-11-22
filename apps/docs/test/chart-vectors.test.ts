import { readFileSync } from "node:fs"
import { describe, expect, test } from "vitest"
import * as geometry from "@/registry/werewolf/lib/chart/geometry"
import { chartVectors, vectorsPath } from "../../../packages/core/scripts/chart-vectors.mjs"

const fixture = JSON.parse(readFileSync(vectorsPath, "utf8"))
const roundTrip = (value: unknown) => JSON.parse(JSON.stringify(value))

describe("chart geometry vectors", () => {
  test("the committed vectors equal what the web geometry computes now", () => {
    // Run `npm run chart:vectors -w @werewolf-ui/core` after a change to lib/chart/geometry.ts, then revisit the native ports.
    expect(roundTrip(chartVectors(geometry))).toEqual(fixture)
  })

  test("the vectors cover signed values, constants, nulls and one-point series", () => {
    expect(fixture.valueDomain.some((item: { values: number[] }) => item.values.some((value) => value < 0) && item.values.some((value) => value > 0))).toBe(true)
    expect(fixture.valueDomain.some((item: { values: number[] }) => item.values.length > 1 && new Set(item.values).size === 1)).toBe(true)
    expect(fixture.stackValues.some((item: { values: Array<number | null> }) => item.values.includes(null))).toBe(true)
    expect(fixture.smoothPath.some((item: { points: unknown[] }) => item.points.length === 1)).toBe(true)
    expect(fixture.lineSegments.some((item: { points: unknown[] }) => item.points.length === 1)).toBe(true)
    expect(fixture.stackValues.some((item: { values: number[] }) => item.values.some((value) => value < 0))).toBe(true)
  })

  test("the vectors carry the constants the native ports repeat", () => {
    expect(fixture.constants).toMatchObject({ BAR_SHARE: 0.62, BAR_MAX: 28, STACK_MAX: 44, BAR_GAP: 2, PART_GAP: 2, ACTIVE_GROWTH: 4 })
  })
})
