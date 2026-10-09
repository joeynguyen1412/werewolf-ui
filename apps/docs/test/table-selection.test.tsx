// @vitest-environment jsdom
// Row selection: the header checkbox follows the rows, the bar counts and names the picked rows, focus never drops.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"

import { Button } from "@/registry/werewolf/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, tableRowClassName } from "@/registry/werewolf/ui/table"
import {
  TableRowSelect,
  TableSelectAll,
  TableSelection,
  TableSelectionBar,
  tableSelectionBarClassName,
} from "@/registry/werewolf/ui/table-selection"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const PEOPLE = [
  { value: "ada", label: "Ada Lovelace" },
  { value: "grace", label: "Grace Hopper" },
  { value: "alan", label: "Alan Turing" },
  { value: "katherine", label: "Katherine Johnson" },
  { value: "linus", label: "Linus Torvalds" },
]

function Members({
  people = PEOPLE,
  max,
  ...selection
}: { people?: typeof PEOPLE; max?: number } & Omit<React.ComponentProps<typeof TableSelection>, "children">) {
  return (
    <TableSelection {...selection}>
      <TableSelectionBar max={max}>
        <Button variant="destructive-soft" size="sm">
          Delete
        </Button>
      </TableSelectionBar>
      <Table aria-label="Members">
        <TableHeader>
          <TableRow>
            <TableHead fit>
              <TableSelectAll aria-label="Select all members" />
            </TableHead>
            <TableHead>Name</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {people.map((p) => (
            <TableRow key={p.value}>
              <TableCell fit>
                <TableRowSelect value={p.value} label={p.label} />
              </TableCell>
              <TableCell>{p.label}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableSelection>
  )
}

describe("TableSelection in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeAll(() => {
    // jsdom has no layout; the checkbox's hidden form input measures the box with this.
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
  })

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  const all = () => container.querySelector<HTMLButtonElement>("[data-slot=table-select-all]")!
  const row = (label: string) => container.querySelector<HTMLButtonElement>(`[aria-label="Select ${label}"]`)!
  const bar = () => container.querySelector<HTMLElement>("[data-slot=table-selection-bar]")
  const button = (name: string) => [...container.querySelectorAll("button")].find((b) => b.textContent === name)
  // The selection count, not the Table's own pending status.
  const status = () => container.querySelector('[role="status"]:not([data-slot=table-pending-status])')!.textContent

  test("each row checkbox is named after its label", () => {
    act(() => root.render(<Members />))
    expect(row("Ada Lovelace").getAttribute("role")).toBe("checkbox")
    expect(all().getAttribute("aria-label")).toBe("Select all members")
  })

  test("the header checkbox is off with nothing picked, partly on with some, on with all", () => {
    act(() => root.render(<Members />))
    expect(all().getAttribute("aria-checked")).toBe("false")
    act(() => row("Ada Lovelace").click())
    expect(all().getAttribute("aria-checked")).toBe("mixed")
    for (const p of PEOPLE.slice(1)) act(() => row(p.label).click())
    expect(all().getAttribute("aria-checked")).toBe("true")
  })

  test("the header checkbox picks every row, then clears them", () => {
    act(() => root.render(<Members defaultValue={["ada"]} />))
    act(() => all().click())
    expect(PEOPLE.every((p) => row(p.label).getAttribute("aria-checked") === "true")).toBe(true)
    act(() => all().click())
    expect(PEOPLE.every((p) => row(p.label).getAttribute("aria-checked") === "false")).toBe(true)
  })

  test("the bar shows only while a row is picked, with the count and the names", () => {
    act(() => root.render(<Members />))
    expect(bar()).toBeNull()
    act(() => row("Grace Hopper").click())
    expect(bar()!.textContent).toContain("1 of 5 rows selected")
    expect(bar()!.querySelector("[data-slot=table-selection-names]")!.textContent).toBe("Grace Hopper")
    expect(bar()!.textContent).toContain("Delete")
  })

  test("past max names, the rest is a count", () => {
    act(() => root.render(<Members defaultValue={["ada", "grace", "alan", "katherine", "linus"]} />))
    const names = bar()!.querySelector("[data-slot=table-selection-names]")!
    expect(names.querySelector("[data-slot=table-selection-list]")!.textContent).toBe("Ada Lovelace, Grace Hopper, Alan Turing")
    const more = names.querySelector("[data-slot=table-selection-more]")!
    expect(more.textContent).toBe("+2 more")
    expect(more.querySelector(".sr-only")!.textContent).toBe(" more")
  })

  test("max sets how many names show", () => {
    act(() => root.render(<Members max={1} defaultValue={["ada", "grace"]} />))
    expect(bar()!.querySelector("[data-slot=table-selection-list]")!.textContent).toBe("Ada Lovelace")
    expect(bar()!.querySelector("[data-slot=table-selection-more]")!.textContent).toBe("+1 more")
  })

  test("names follow the order the rows were picked", () => {
    act(() => root.render(<Members />))
    act(() => row("Alan Turing").click())
    act(() => row("Ada Lovelace").click())
    expect(bar()!.querySelector("[data-slot=table-selection-list]")!.textContent).toBe("Alan Turing, Ada Lovelace")
  })

  test("Select all picks every row, hides itself and moves focus to Clear selection", () => {
    act(() => root.render(<Members defaultValue={["ada"]} />))
    act(() => button("Select all")!.click())
    expect(bar()!.textContent).toContain("5 of 5 rows selected")
    expect(button("Select all")).toBeUndefined()
    expect(document.activeElement).toBe(button("Clear selection"))
  })

  test("Clear selection empties it, hides the bar and moves focus to the header checkbox", () => {
    act(() => root.render(<Members defaultValue={["ada", "grace"]} />))
    act(() => button("Clear selection")!.click())
    expect(bar()).toBeNull()
    expect(all().getAttribute("aria-checked")).toBe("false")
    expect(document.activeElement).toBe(all())
  })

  test("a status region announces the count, and is empty with nothing picked", () => {
    act(() => root.render(<Members />))
    expect(status()).toBe("")
    act(() => row("Ada Lovelace").click())
    expect(status()).toBe("1 of 5 rows selected")
  })

  test("onValueChange gets the new values; value controls them", () => {
    const changes: string[][] = []
    act(() => root.render(<Members value={["ada"]} onValueChange={(v) => changes.push(v)} />))
    act(() => row("Grace Hopper").click())
    expect(changes).toEqual([["ada", "grace"]])
    // Controlled: nothing changes until the parent passes the new value.
    expect(row("Grace Hopper").getAttribute("aria-checked")).toBe("false")
    act(() => root.render(<Members value={["ada", "grace"]} onValueChange={(v) => changes.push(v)} />))
    expect(row("Grace Hopper").getAttribute("aria-checked")).toBe("true")
  })

  test("a row that goes away leaves the count", () => {
    act(() => root.render(<Members defaultValue={["ada"]} />))
    act(() => root.render(<Members defaultValue={["ada"]} people={PEOPLE.slice(0, 2)} />))
    expect(bar()!.textContent).toContain("1 of 2 rows selected")
  })
})

describe("TableSelection markup", () => {
  test("a picked row takes the muted accent through its row checkbox", () => {
    const classes = tableRowClassName.split(" ")
    expect(classes).toEqual(
      expect.arrayContaining([
        "has-[[data-slot=table-row-select][aria-checked=true]]:bg-accent-muted",
        "has-[[data-slot=table-row-select][aria-checked=true]]:text-text-on-muted",
      ])
    )
  })

  test("the root lays out the bar, toolbars and table in a column", () => {
    expect(renderToStaticMarkup(<Members />)).toMatch(/^<div data-slot="table-selection" class="flex w-full flex-col gap-md">/)
  })

  test("on the server, picked rows are checked; the bar waits for the rows to register", () => {
    const out = renderToStaticMarkup(<Members defaultValue={["ada"]} />)
    expect(out).toMatch(/<button[^>]*role="checkbox"[^>]*aria-checked="true"[^>]*aria-label="Select Ada Lovelace"/)
    expect(out).not.toContain('data-slot="table-selection-bar"')
  })

  test("the bar is a page surface: border, container corners, one step less padding top and bottom", () => {
    expect(tableSelectionBarClassName.split(" ")).toEqual(
      expect.arrayContaining(["rounded-container", "border", "border-border", "bg-background-surface", "px-lg", "py-md"])
    )
  })

  test("a part outside a TableSelection says so", () => {
    expect(() => renderToStaticMarkup(<TableRowSelect value="ada" label="Ada Lovelace" />)).toThrow(
      "TableRowSelect must be inside a TableSelection"
    )
    expect(() => renderToStaticMarkup(<TableSelectAll />)).toThrow("TableSelectAll must be inside a TableSelection")
    expect(() => renderToStaticMarkup(<TableSelectionBar />)).toThrow("TableSelectionBar must be inside a TableSelection")
  })
})

// Type check only (tsc): a row checkbox needs its value and the label the bar shows.
export function RowSelectNeedsValueAndLabel() {
  return (
    <TableSelection>
      {/* @ts-expect-error value is required */}
      <TableRowSelect label="Ada Lovelace" />
      {/* @ts-expect-error label is required */}
      <TableRowSelect value="ada" />
      <TableRowSelect value="ada" label="Ada Lovelace" />
    </TableSelection>
  )
}
