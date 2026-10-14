// The components index shortens registry descriptions (written for agents, often listing the API) to one summary.
import { describe, expect, test } from "vitest"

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
