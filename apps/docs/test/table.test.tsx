import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/table.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  tableCaptionClassName,
  tableCellVariants,
  tableClassName,
  tableFooterClassName,
  tableHeadVariants,
  tableRowClassName,
} from "@/registry/werewolf/ui/table"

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
    expect(out).toMatch(/^<div data-slot="table-container" class="relative w-full overflow-x-auto"><table data-slot="table" class="[^"]+" aria-label="Invoices">/)
    expect(out).toContain('<th data-slot="table-head" scope="col"')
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

describe("Table matches components/table.spec.json", () => {
  test("every bound token is a class on its part", () => {
    const byPart: Record<string, Set<string>> = {
      root: new Set(tableClassName.split(" ")),
      row: new Set(tableRowClassName.split(" ")),
      head: new Set(tableHeadVariants().split(" ")),
      cell: new Set(tableCellVariants().split(" ")),
      footer: new Set(tableFooterClassName.split(" ")),
      caption: new Set(tableCaptionClassName.split(" ")),
    }
    const missing = bindingsFor(tableSpec, {})
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })
})
