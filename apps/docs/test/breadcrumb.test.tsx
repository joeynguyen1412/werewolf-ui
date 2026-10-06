import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/breadcrumb.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  breadcrumbEllipsisClassName,
  breadcrumbLinkClassName,
  breadcrumbListClassName,
  breadcrumbPageClassName,
  breadcrumbSeparatorClassName,
} from "@/registry/werewolf/ui/breadcrumb"

const breadcrumbSpec = spec as ComponentSpec
const html = (node: React.ReactElement) => renderToStaticMarkup(node)

const path = (
  <Breadcrumb>
    <BreadcrumbList>
      <BreadcrumbItem>
        <BreadcrumbLink href="#projects">Projects</BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbSeparator />
      <BreadcrumbItem>
        <BreadcrumbPage>Settings</BreadcrumbPage>
      </BreadcrumbItem>
    </BreadcrumbList>
  </Breadcrumb>
)

describe("Breadcrumb markup", () => {
  test("a nav named Breadcrumb with an ordered list of steps", () => {
    const out = html(path)
    expect(out).toMatch(/^<nav data-slot="breadcrumb" aria-label="Breadcrumb"><ol /)
    expect(out).toContain('<a data-slot="breadcrumb-link"')
  })

  test("aria-label renames the nav", () => {
    expect(html(<Breadcrumb aria-label="Folder path" />)).toContain('aria-label="Folder path"')
  })

  test("the current page is text with aria-current, not a link", () => {
    expect(html(path)).toMatch(/<span data-slot="breadcrumb-page" aria-current="page"[^>]*>Settings<\/span>/)
  })

  test("the caret is hidden from screen readers and turns around in a right-to-left page", () => {
    expect(html(path)).toMatch(/<li data-slot="breadcrumb-separator" role="presentation" aria-hidden="true"/)
    expect(breadcrumbSeparatorClassName.split(" ")).toContain("[&_svg]:rtl:rotate-180")
  })

  test("asChild puts the link's look on the app's own link", () => {
    const out = html(
      <BreadcrumbLink asChild>
        <a href="#home" data-router="">
          Home
        </a>
      </BreadcrumbLink>
    )
    expect(out).toMatch(/^<a href="#home" data-router="" data-slot="breadcrumb-link" class="[^"]+">Home<\/a>$/)
  })
})

describe("Breadcrumb matches components/breadcrumb.spec.json", () => {
  test("every bound token is a class on its part", () => {
    const byPart: Record<string, Set<string>> = {
      list: new Set(breadcrumbListClassName.split(" ")),
      link: new Set(breadcrumbLinkClassName.split(" ")),
      current: new Set(breadcrumbPageClassName.split(" ")),
      separator: new Set(breadcrumbSeparatorClassName.split(" ")),
      ellipsis: new Set(breadcrumbEllipsisClassName.split(" ")),
    }
    const missing = bindingsFor(breadcrumbSpec, {})
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("every example ends on the current page, and any icon button in it is named", () => {
    for (const example of breadcrumbSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      expect(out, example.title).toMatch(/aria-current="page"[^>]*>[^<]+<\/span><\/li><\/ol><\/nav>$/)
      for (const [button] of out.matchAll(/<button[^>]*>/g)) expect(button, example.title).toMatch(/aria-label="[^"]+"/)
    }
  })
})
