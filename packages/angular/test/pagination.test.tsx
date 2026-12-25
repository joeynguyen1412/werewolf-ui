import { describe, expect, test } from "vitest"

import * as RP from "@/registry/werewolf/ui/pagination"
import { sameAsReact } from "./helpers/from-react"

describe("Pagination", () => {
  for (const [page, pageCount] of [[1, 1], [1, 5], [3, 5], [6, 12], [12, 12]] as const)
    for (const links of [false, true])
      test(`page ${page} of ${pageCount}${links ? ", links" : ""}`, async () => {
        const getHref = links ? (n: number) => `/posts?page=${n}` : undefined
        await sameAsReact(<RP.Pagination page={page} pageCount={pageCount} getHref={getHref} onPageChange={links ? undefined : () => {}} />)
      })
  test("your own items", async () => {
    await sameAsReact(<RP.Pagination>
        <RP.PaginationContent>
          <RP.PaginationItem><RP.PaginationPrevious href="/1">Newer</RP.PaginationPrevious></RP.PaginationItem>
          <RP.PaginationItem><RP.PaginationLink href="/2" isActive>2</RP.PaginationLink></RP.PaginationItem>
          <RP.PaginationItem><RP.PaginationEllipsis /></RP.PaginationItem>
          <RP.PaginationItem><RP.PaginationNext href="/3" disabled /></RP.PaginationItem>
        </RP.PaginationContent>
      </RP.Pagination>)
  })
})
