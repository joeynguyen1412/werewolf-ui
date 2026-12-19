import { describe, expect, test } from "vitest"
import { h } from "vue"
import { mount } from "@vue/test-utils"

import * as RP from "@/registry/werewolf/ui/pagination"
import * as VP from "@/registry/werewolf/vue/ui/pagination"
import { expectParity } from "./helpers/parity"

describe("Pagination", () => {
  for (const [page, pageCount] of [[1, 1], [1, 5], [3, 5], [6, 12], [12, 12]] as const)
    for (const links of [false, true])
      test(`page ${page} of ${pageCount}${links ? ", links" : ""}`, async () => {
        const getHref = links ? (n: number) => `/posts?page=${n}` : undefined
        await expectParity(
          <RP.Pagination page={page} pageCount={pageCount} getHref={getHref} onPageChange={links ? undefined : () => {}} />,
          VP.Pagination,
          { page, pageCount, getHref },
        )
      })
  test("your own items", async () => {
    await expectParity(
      <RP.Pagination>
        <RP.PaginationContent>
          <RP.PaginationItem><RP.PaginationPrevious href="/1">Newer</RP.PaginationPrevious></RP.PaginationItem>
          <RP.PaginationItem><RP.PaginationLink href="/2" isActive>2</RP.PaginationLink></RP.PaginationItem>
          <RP.PaginationItem><RP.PaginationEllipsis /></RP.PaginationItem>
          <RP.PaginationItem><RP.PaginationNext href="/3" disabled /></RP.PaginationItem>
        </RP.PaginationContent>
      </RP.Pagination>,
      VP.Pagination,
      {},
      {
        default: () =>
          h(VP.PaginationContent, null, () => [
            h(VP.PaginationItem, null, () => h(VP.PaginationPrevious, { href: "/1" }, () => "Newer")),
            h(VP.PaginationItem, null, () => h(VP.PaginationLink, { href: "/2", isActive: true }, () => "2")),
            h(VP.PaginationItem, null, () => h(VP.PaginationEllipsis)),
            h(VP.PaginationItem, null, () => h(VP.PaginationNext, { href: "/3", disabled: true })),
          ]),
      },
    )
  })
  test("a press on a page sets it, and Previous goes back from there", async () => {
    const wrapper = mount(VP.Pagination, { props: { page: 2, pageCount: 5 } })
    await wrapper.get('[aria-label="Page 4"]').trigger("click")
    expect(wrapper.emitted("update:page")?.at(-1)).toEqual([4])
    await wrapper.findAll('[data-slot="pagination-link"]')[0].trigger("click")
    expect(wrapper.emitted("update:page")?.at(-1)).toEqual([3])
  })
})
