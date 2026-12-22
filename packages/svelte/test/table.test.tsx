import { describe, expect, test } from "vitest"
import { flushSync, tick } from "svelte"

import * as RT from "@/registry/werewolf/ui/table"
import { TableRowSelect as RRowSelect, TableSelectAll as RAll, TableSelection as RSelection, TableSelectionBar as RBar } from "@/registry/werewolf/ui/table-selection"
import { expectClientParity, expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const imports = ui("table", "Table", "TableHeader", "TableBody", "TableFooter", "TableRow", "TableHead", "TableCell", "TableCaption", "TableEmpty", "TableToolbar", "TableActions", "TableSelection", "TableSelectAll", "TableRowSelect", "TableSelectionBar")

describe("Table", () => {
  for (const pending of [false, true])
    for (const sortDirection of ["ascending", "none"] as const)
      test(`${pending ? "pending, " : ""}sorted ${sortDirection}`, async () => {
        await expectParity(
          <>
            <RT.TableToolbar><span>Search</span><RT.TableActions>Export</RT.TableActions></RT.TableToolbar>
            <RT.Table pending={pending} className="min-w-96">
              <RT.TableCaption>Members</RT.TableCaption>
              <RT.TableHeader>
                <RT.TableRow>
                  <RT.TableHead sortDirection={sortDirection} onSort={() => {}}>Name</RT.TableHead>
                  <RT.TableHead numeric>Seats</RT.TableHead>
                  <RT.TableHead fit align="center">Actions</RT.TableHead>
                </RT.TableRow>
              </RT.TableHeader>
              <RT.TableBody>
                <RT.TableRow selected><RT.TableCell>Linh</RT.TableCell><RT.TableCell numeric>3</RT.TableCell><RT.TableCell fit>Edit</RT.TableCell></RT.TableRow>
                <RT.TableEmpty colSpan={3}>No members match your search.</RT.TableEmpty>
              </RT.TableBody>
              <RT.TableFooter><RT.TableRow><RT.TableCell>Total</RT.TableCell></RT.TableRow></RT.TableFooter>
            </RT.Table>
          </>,
          sv(
            imports,
            `<TableToolbar><span>Search</span><TableActions>Export</TableActions></TableToolbar>
<Table pending={${pending}} class="min-w-96">
  <TableCaption>Members</TableCaption>
  <TableHeader><TableRow>
    <TableHead sortDirection="${sortDirection}" onSort={() => {}}>Name</TableHead>
    <TableHead numeric>Seats</TableHead>
    <TableHead fit align="center">Actions</TableHead>
  </TableRow></TableHeader>
  <TableBody>
    <TableRow selected><TableCell>Linh</TableCell><TableCell numeric>3</TableCell><TableCell fit>Edit</TableCell></TableRow>
    <TableEmpty colspan={3}>No members match your search.</TableEmpty>
  </TableBody>
  <TableFooter><TableRow><TableCell>Total</TableCell></TableRow></TableFooter>
</Table>`,
          ),
        )
      })

  test("a sortable header calls onSort", async () => {
    let sorted = 0
    const { host, destroy } = await mountSvelte(sv(imports, `<table><thead><tr><TableHead onSort={p.onSort}>Name</TableHead></tr></thead></table>`, `let p = $props()`), { onSort: () => sorted++ })
    host.querySelector("button")!.click()
    expect(sorted).toBe(1)
    destroy()
  })
})

const people = [
  { id: "a", name: "Linh" },
  { id: "b", name: "An" },
  { id: "c", name: "Minh" },
  { id: "d", name: "Hoa" },
  { id: "e", name: "Tuan" },
]
const react = (defaultValue: string[]) => (
  <RSelection defaultValue={defaultValue}>
    <RBar max={2}>
      <button type="button">Archive</button>
    </RBar>
    <RT.Table>
      <RT.TableBody>
        <RT.TableRow><RT.TableCell><RAll /></RT.TableCell></RT.TableRow>
        {people.map((p) => (
          <RT.TableRow key={p.id}><RT.TableCell><RRowSelect value={p.id} label={p.name} /></RT.TableCell></RT.TableRow>
        ))}
      </RT.TableBody>
    </RT.Table>
  </RSelection>
)
const content = `<TableSelectionBar max={2}><button type="button">Archive</button></TableSelectionBar>
<Table><TableBody>
  <TableRow><TableCell><TableSelectAll /></TableCell></TableRow>
  {#each p.people as person (person.id)}<TableRow><TableCell><TableRowSelect value={person.id} label={person.name} /></TableCell></TableRow>{/each}
</TableBody></Table>`
const selection = (attrs: string) => sv(imports, `<TableSelection ${attrs}>${content}</TableSelection>`, `let p = $props()`)

describe("TableSelection", () => {
  // The rows register once they are on the page, so the bar shows only in the browser, as in React.
  test("in the browser: one picked row", async () => {
    await expectClientParity(react(["a"]), selection(`defaultValue={["a"]}`), { props: { people } })
  })

  test("in the browser: bar with names and +N, partly on", async () => {
    await expectClientParity(react(["c", "a", "d"]), selection(`defaultValue={["c", "a", "d"]}`), { props: { people } })
  })

  test("in the browser: all picked hides Select all", async () => {
    const all = people.map((p) => p.id)
    await expectClientParity(react(all), selection(`defaultValue={${JSON.stringify(all)}}`), { props: { people } })
  })

  test("select all, clear, and focus moves", async () => {
    const { host, destroy } = await mountSvelte(
      sv(imports, `<TableSelection bind:value>${content}</TableSelection><output>{value.join(",")}</output>`, `let p = $props()\nlet value = $state([])`),
      { people },
      document.body.appendChild(document.createElement("div")),
    )
    const settle = async () => {
      flushSync()
      await tick()
      flushSync()
    }
    const value = () => host.querySelector("output")!.textContent
    const barButton = (name: string) => [...host.querySelectorAll<HTMLButtonElement>('[data-slot="table-selection-bar"] button')].find((b) => b.textContent?.trim() === name)!
    await settle()
    expect(host.querySelector('[data-slot="table-selection-bar"]')).toBeNull()
    host.querySelectorAll<HTMLElement>('[data-slot="table-row-select"]')[1].click()
    await settle()
    expect(value()).toBe("b")
    expect(host.querySelector('[data-slot="table-select-all"]')!.getAttribute("data-state")).toBe("indeterminate")
    expect(host.querySelector('[data-slot="table-selection"] > p[role="status"]')!.textContent).toBe("1 of 5 rows selected")
    barButton("Select all").click()
    await settle()
    expect(value()).toBe("b,a,c,d,e")
    expect(document.activeElement?.textContent?.trim()).toBe("Clear selection")
    barButton("Clear selection").click()
    await settle()
    expect(value()).toBe("")
    expect(document.activeElement?.getAttribute("data-slot")).toBe("table-select-all")
    host.querySelector<HTMLElement>('[data-slot="table-select-all"]')!.click()
    await settle()
    expect(value()).toBe("a,b,c,d,e")
    host.querySelector<HTMLElement>('[data-slot="table-select-all"]')!.click()
    await settle()
    expect(value()).toBe("")
    destroy()
    document.body.innerHTML = ""
  })
})
