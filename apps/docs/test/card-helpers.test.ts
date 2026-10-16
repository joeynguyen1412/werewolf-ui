// The components index shortens registry descriptions (written for agents, often listing the API) to one summary.
import { describe, expect, test } from "vitest"

import { fitScale, fitShift } from "@/components/fit-stage"
import { cardSummary, components } from "@/lib/nav"

const description = (name: string) => components.find((c) => c.name === name)!.description

describe("cardSummary", () => {
  test.each([
    ["dropdown-menu", "A menu of actions behind a button."],
    ["pagination", "Moves between pages."],
    ["table", "Rows of data."],
    ["sheet", "A dialog that slides in from an edge."],
    ["sidebar", "App shell navigation."],
    ["button", "Triggers an action."],
  ])("%s", (name, summary) => {
    expect(cardSummary(description(name))).toBe(summary)
  })

  test("a colon after the first sentence does not cut it", () => {
    expect(cardSummary("Picks a date. Parts: Calendar, Popover.")).toBe("Picks a date.")
  })

  test("text with no sentence end and no colon comes back whole", () => {
    expect(cardSummary("A pill")).toBe("A pill")
  })
})

describe("fitScale", () => {
  const box = { width: 280, height: 224 }
  test("content that fits keeps its size", () => expect(fitScale({ width: 120, height: 32 }, box)).toBe(1))
  test("taller content shrinks to the box height", () => expect(fitScale({ width: 280, height: 448 }, box)).toBe(0.5))
  test("wider content shrinks to the box width", () => expect(fitScale({ width: 560, height: 100 }, box)).toBe(0.5))
  test("both: the tighter side wins", () => expect(fitScale({ width: 560, height: 896 }, box)).toBe(0.25))
  test("zero-size content (nothing rendered yet) stays at 1", () => {
    expect(fitScale({ width: 0, height: 0 }, box)).toBe(1)
    expect(fitScale({ width: 100, height: 0 }, box)).toBe(1)
  })
})

describe("fitShift", () => {
  test("content within its row stays put", () => expect(fitShift(280, 280)).toBe(0))
  // A 4-step Stepper is 320px in a 194px row: its middle is 63px past the row's, so it moves back by that much.
  test("overflow past the end moves back by half", () => expect(fitShift(194, 320)).toBe(-63))
  test("a right-to-left row overflows the other way", () => expect(fitShift(194, 320, true)).toBe(63))
})
