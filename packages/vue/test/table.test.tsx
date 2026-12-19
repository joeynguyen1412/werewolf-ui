import { describe, expect, test } from "vitest"
import { h } from "vue"
import { mount } from "@vue/test-utils"

import * as RT from "@/registry/werewolf/ui/table"
import * as VT from "@/registry/werewolf/vue/ui/table"
import { expectParity } from "./helpers/parity"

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
          { render: () => [
            h(VT.TableToolbar, null, () => [h("span", "Search"), h(VT.TableActions, null, () => "Export")]),
            h(VT.Table, { pending, class: "min-w-96" }, () => [
              h(VT.TableCaption, null, () => "Members"),
              h(VT.TableHeader, null, () =>
                h(VT.TableRow, null, () => [
                  h(VT.TableHead, { sortDirection, sortable: true }, () => "Name"),
                  h(VT.TableHead, { numeric: true }, () => "Seats"),
                  h(VT.TableHead, { fit: true, align: "center" }, () => "Actions"),
                ]),
              ),
              h(VT.TableBody, null, () => [
                h(VT.TableRow, { selected: true }, () => [h(VT.TableCell, null, () => "Linh"), h(VT.TableCell, { numeric: true }, () => "3"), h(VT.TableCell, { fit: true }, () => "Edit")]),
                h(VT.TableEmpty, { colspan: 3 }, () => "No members match your search."),
              ]),
              h(VT.TableFooter, null, () => h(VT.TableRow, null, () => h(VT.TableCell, null, () => "Total"))),
            ]),
          ] },
        )
      })
  test("a sortable header emits sort", async () => {
    const wrapper = mount(VT.TableHead, { props: { sortable: true }, slots: { default: () => "Name" } })
    await wrapper.get("button").trigger("click")
    expect(wrapper.emitted("sort")).toHaveLength(1)
  })
})
