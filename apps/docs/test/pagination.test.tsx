// @vitest-environment jsdom
// The page range, then links and buttons in jsdom.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/pagination.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Pagination,
  paginationContentClassName,
  paginationEllipsisClassName,
  paginationLinkVariants,
  paginationRange,
} from "@/registry/werewolf/ui/pagination"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const paginationSpec = spec as ComponentSpec
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const E = "ellipsis"

describe("paginationRange", () => {
  test.each([
    [1, 10, [1, 2, 3, 4, 5, E, 10]],
    [4, 10, [1, 2, 3, 4, 5, E, 10]],
    [5, 10, [1, E, 4, 5, 6, E, 10]],
    [7, 10, [1, E, 6, 7, 8, 9, 10]],
    [10, 10, [1, E, 6, 7, 8, 9, 10]],
    [3, 5, [1, 2, 3, 4, 5]],
    [2, 3, [1, 2, 3]],
    [1, 2, [1, 2]],
    [1, 1, [1]],
  ] as const)("page %i of %i", (page, count, expected) => {
    expect(paginationRange(page, count)).toEqual(expected)
  })

  test("the list keeps its length while the current page moves, so the links don't jump", () => {
    const lengths = new Set(Array.from({ length: 20 }, (_, i) => paginationRange(i + 1, 20).length))
    expect([...lengths]).toEqual([7])
    expect(new Set(Array.from({ length: 20 }, (_, i) => paginationRange(i + 1, 20, 2).length)).size).toBe(1)
  })
})

describe("Pagination markup", () => {
  test("a nav named Pagination; with getHref every page is a real link named Page n", () => {
    const out = html(<Pagination page={4} pageCount={12} getHref={(p) => `?page=${p}`} />)
    expect(out).toMatch(/^<nav data-slot="pagination" aria-label="Pagination">/)
    expect(out).toMatch(/<a data-slot="pagination-link" aria-current="page"[^>]* aria-label="Page 4" href="\?page=4"/)
    expect(out).toMatch(/<a [^>]*aria-label="Page 12" href="\?page=12"/)
    expect(out).toContain('href="?page=3"')
    expect(out).toContain('href="?page=5"')
  })

  test("Previous on the first page is a link with no href and aria-disabled", () => {
    const out = html(<Pagination page={1} pageCount={3} getHref={(p) => `?page=${p}`} />)
    const previous = out.match(/<a [^>]*>(?:(?!<\/a>).)*Previous<\/a>/)![0]
    expect(previous).not.toContain("href=")
    expect(previous).toContain('aria-disabled="true"')
  })

  test("the current page is secondary, the others ghost, so it stands out by more than color", () => {
    expect(paginationLinkVariants(true).split(" ")).toEqual(expect.arrayContaining(["border-border", "bg-background-raised", "shadow-low"]))
    expect(paginationLinkVariants(false).split(" ")).toContain("bg-transparent")
  })

  test("the ellipsis is hidden from screen readers", () => {
    expect(html(<Pagination page={6} pageCount={12} />)).toMatch(/<span data-slot="pagination-ellipsis" aria-hidden="true"/)
  })
})

describe("Pagination with buttons", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  const button = (name: string) => [...container.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent) === name)!

  test("a press calls onPageChange with the page; Next and Previous step by one", async () => {
    const pages: number[] = []
    await act(async () => root.render(<Pagination page={2} pageCount={5} onPageChange={(p) => pages.push(p)} />))
    await act(async () => button("Page 4").click())
    await act(async () => button("Next").click())
    await act(async () => button("Previous").click())
    expect(pages).toEqual([4, 3, 1])
  })

  test("Next is disabled on the last page", async () => {
    await act(async () => root.render(<Pagination page={5} pageCount={5} onPageChange={() => {}} />))
    expect(button("Next").disabled).toBe(true)
    expect(button("Previous").disabled).toBe(false)
  })
})

describe("Pagination matches components/pagination.spec.json", () => {
  test("every bound token is a class on its part", () => {
    const link = new Set(paginationLinkVariants(false).split(" "))
    const byPart: Record<string, Set<string>> = {
      content: new Set(paginationContentClassName.split(" ")),
      link,
      hitArea: link,
      ellipsis: new Set(paginationEllipsisClassName.split(" ")),
    }
    const missing = bindingsFor(paginationSpec, {})
      .filter((b) => !(byPart[b.part]?.has(b.className) || (b.className.startsWith("hover:") && byPart[b.part]?.has(`pointer-fine:${b.className}`))))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })
})
