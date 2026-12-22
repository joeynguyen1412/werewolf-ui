import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/table.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import {
  Table,
  TableActions,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
  TableToolbar,
  tableActionsClassName,
  tableBodyClassName,
  tableCaptionClassName,
  tableCellVariants,
  tableClassName,
  tableEmptyClassName,
  tableFooterClassName,
  tableHeadVariants,
  tableRowClassName,
  tableSortButtonClassName,
  tableToolbarClassName,
} from "@/registry/werewolf/ui/table"
import { tableSelectionBarClassName } from "@/registry/werewolf/ui/table-selection"

const tableSpec = spec as ComponentSpec
const html = (node: React.ReactElement) => renderToStaticMarkup(node)

describe("Table markup", () => {
  test("a native table inside a container that scrolls sideways", () => {
    const out = html(
      <Table aria-label="Invoices">
        <TableHeader>
          <TableRow>
            <TableHead>Invoice</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>INV-001</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    )
    expect(out).toMatch(
      /^<span data-slot="table-pending-status" role="status" aria-live="polite" class="sr-only"><\/span><div data-slot="table-container" class="relative w-full overflow-x-auto [^"]*"><table data-slot="table" class="[^"]+" aria-label="Invoices">/
    )
    expect(out).toContain('<th data-slot="table-head" scope="col"')
  })

  test("pending keeps the rows, dims the body, marks the table busy and says so in a polite status next to it", () => {
    const rows = (
      <TableBody>
        <TableRow>
          <TableCell>INV-001</TableCell>
        </TableRow>
      </TableBody>
    )
    const out = html(<Table aria-label="Invoices" pending pendingLabel="Loading page 2">{rows}</Table>)
    expect(out).toMatch(/^<span data-slot="table-pending-status" role="status" aria-live="polite" class="sr-only">Loading page 2<\/span><div data-slot="table-container" data-pending="true" aria-busy="true" class="[^"]*data-pending:\[&amp;_tbody\]:opacity-pending/)
    expect(out).toContain("INV-001")
    expect(html(<Table pending>{rows}</Table>)).toContain(">Loading</span>")
    const idle = html(<Table>{rows}</Table>)
    expect(idle).not.toContain("aria-busy")
    expect(idle).not.toContain("data-pending=")
    expect(tableBodyClassName.split(" ")).toEqual(expect.arrayContaining(["transition-opacity", "duration-medium", "motion-reduce:transition-none"]))
  })

  test("numeric cells are end-aligned, mono and tabular, on the header too", () => {
    for (const classes of [tableCellVariants({ numeric: true }), tableHeadVariants({ numeric: true })]) {
      const list = classes.split(" ")
      expect(list).toEqual(expect.arrayContaining(["font-mono", "tabular-nums", "text-end"]))
      expect(list).not.toContain("text-start")
    }
  })

  test("align sets where the content sits", () => {
    expect(tableCellVariants({ align: "center" }).split(" ")).toContain("text-center")
    expect(tableCellVariants().split(" ")).toContain("text-start")
  })

  test("header and footer rows don't highlight on hover; the last body row has no divider", () => {
    expect(html(<TableHeader />)).toContain("[&amp;_tr]:hover:bg-none")
    expect(tableFooterClassName.split(" ")).toContain("[&_tr]:hover:bg-none")
    expect(html(<TableBody />)).toContain("[&amp;_tr:last-child]:border-b-0")
  })

  test("a row layers the neutral overlay on hover, never transition-colors", () => {
    const classes = tableRowClassName.split(" ")
    expect(classes).toContain("hover:overlay-hover")
    expect(classes).not.toContain("transition-colors")
  })
})

describe("Table slots", () => {
  test("a sortable header is a button with a caret; aria-sort only on the sorted column", () => {
    const sorted = html(
      <TableHead sortDirection="descending" onSort={() => {}}>
        Name
      </TableHead>
    )
    expect(sorted).toMatch(/^<th data-slot="table-head" scope="col" aria-sort="descending"[^>]*><button type="button" data-slot="table-sort"[^>]*>Name<span data-slot="mark-swap"[^>]*><span data-slot="mark"[^>]*><svg/)
    const unsorted = html(<TableHead onSort={() => {}}>Role</TableHead>)
    expect(unsorted).not.toContain("aria-sort")
    expect(unsorted).toContain("<button")
    expect(html(<TableHead>Role</TableHead>)).not.toContain("<button")
  })

  test("a sort button keeps a size-target-min hit area and the caret is decorative", () => {
    expect(tableSortButtonClassName.split(" ")).toEqual(expect.arrayContaining(["before:min-h-(--size-target-min)", "before:min-w-(--size-target-min)"]))
    expect(html(<TableHead onSort={() => {}}>Role</TableHead>)).toMatch(/<svg[^>]* aria-hidden="true"/)
  })

  test("selected paints the row with the muted accent and its strong text color", () => {
    expect(html(<TableRow selected />)).toContain(`data-selected=""`)
    expect(tableRowClassName.split(" ")).toEqual(expect.arrayContaining(["data-selected:bg-accent-muted", "data-selected:text-text-on-muted"]))
    expect(html(<TableRow />)).not.toContain(`data-selected=""`)
  })

  test("fit shrinks a column to its content", () => {
    expect(tableCellVariants({ fit: true }).split(" ")).toEqual(expect.arrayContaining(["w-px", "whitespace-nowrap"]))
  })

  test("TableEmpty is one row across every column", () => {
    expect(html(<TableEmpty colSpan={3}>No members match your search.</TableEmpty>)).toMatch(
      /^<tr data-slot="table-empty"><td colSpan="3" class="[^"]+">No members match your search\.<\/td><\/tr>$/
    )
  })

  test("a toolbar wraps, and TableActions sits at its end", () => {
    const out = html(
      <TableToolbar>
        <span>2 of 24</span>
        <TableActions>
          <button type="button">Invite</button>
        </TableActions>
      </TableToolbar>
    )
    expect(out).toMatch(/^<div data-slot="table-toolbar"/)
    expect(tableToolbarClassName.split(" ")).toContain("flex-wrap")
    expect(tableActionsClassName.split(" ")).toContain("ms-auto")
  })

  test("every Checkbox and icon button in an example is named", () => {
    for (const example of tableSpec.examples) {
      const out = renderToStaticMarkup(
        <>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: { sortBy: () => {}, goToPage: () => {} } })}</>
      )
      for (const [tag] of out.matchAll(/<button[^>]*role="checkbox"[^>]*>/g)) expect(tag, example.title).toMatch(/aria-label="[^"]+"/)
      for (const [, attrs, inner] of out.matchAll(/<button([^>]*)>((?:(?!<\/button>).)*)<\/button>/g)) {
        const named = /aria-label="[^"]+"/.test(attrs) || inner.replace(/<[^>]+>/g, "").trim().length > 0
        expect(named, `${example.title}: ${attrs}`).toBe(true)
      }
    }
  })
})

describe("Table matches components/table.spec.json", () => {
  test("every bound token is a class on its part", () => {
    const byPart: Record<string, Set<string>> = {
      root: new Set(tableClassName.split(" ")),
      row: new Set(tableRowClassName.split(" ")),
      body: new Set(tableBodyClassName.split(" ")),
      head: new Set(tableHeadVariants().split(" ")),
      cell: new Set(tableCellVariants().split(" ")),
      footer: new Set(tableFooterClassName.split(" ")),
      caption: new Set(tableCaptionClassName.split(" ")),
      sort: new Set(tableSortButtonClassName.split(" ")),
      icon: new Set(tableSortButtonClassName.split(" ")),
      empty: new Set(tableEmptyClassName.split(" ")),
      toolbar: new Set(tableToolbarClassName.split(" ")),
      actions: new Set(tableActionsClassName.split(" ")),
      selectionBar: new Set(tableSelectionBarClassName.split(" ")),
    }
    const missing = bindingsFor(tableSpec, {})
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })
})
