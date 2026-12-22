import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import * as RP from "@/registry/werewolf/ui/pagination"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const parts = ui("pagination", "Pagination", "PaginationContent", "PaginationItem", "PaginationLink", "PaginationPrevious", "PaginationNext", "PaginationEllipsis")

describe("Pagination", () => {
  for (const [page, pageCount] of [[1, 1], [1, 5], [3, 5], [6, 12], [12, 12]] as const)
    for (const links of [false, true])
      test(`page ${page} of ${pageCount}${links ? ", links" : ""}`, async () => {
        const getHref = links ? (n: number) => `/posts?page=${n}` : undefined
        await expectParity(
          <RP.Pagination page={page} pageCount={pageCount} getHref={getHref} onPageChange={links ? undefined : () => {}} />,
          sv(parts, `<Pagination {...p} />`, "let p = $props()"),
          { props: { page, pageCount, getHref } },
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
      sv(
        parts,
        `<Pagination><PaginationContent>
  <PaginationItem><PaginationPrevious href="/1">Newer</PaginationPrevious></PaginationItem>
  <PaginationItem><PaginationLink href="/2" isActive>2</PaginationLink></PaginationItem>
  <PaginationItem><PaginationEllipsis /></PaginationItem>
  <PaginationItem><PaginationNext href="/3" disabled /></PaginationItem>
</PaginationContent></Pagination>`,
      ),
    )
  })
  test("a press on a page sets it, and Previous goes back from there", async () => {
    const pages: number[] = []
    const { host, destroy } = await mountSvelte(sv(parts, `<Pagination bind:page pageCount={5} onPageChange={(n) => pages.push(n)} />`, "let page = $state(2)\nlet { pages } = $props()"), { pages })
    host.querySelector<HTMLButtonElement>('[aria-label="Page 4"]')!.click()
    flushSync()
    expect(pages.at(-1)).toBe(4)
    host.querySelectorAll<HTMLButtonElement>('[data-slot="pagination-link"]')[0].click()
    flushSync()
    expect(pages.at(-1)).toBe(3)
    expect(host.querySelector('[aria-current="page"]')!.textContent!.trim()).toBe("3")
    destroy()
  })
})
