// @vitest-environment jsdom
// Markup and token bindings: a description list of label and value pairs, in two orientations.
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"
import { CalendarBlankIcon } from "@phosphor-icons/react"

import spec from "../../../components/metadata.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Metadata,
  MetadataItem,
  metadataIconClassName,
  metadataItemVariants,
  metadataLabelContentClassName,
  metadataLabelVariants,
  metadataValueVariants,
  metadataVariants,
} from "@/registry/werewolf/ui/metadata"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"

const metadataSpec = spec as ComponentSpec
type Orientation = "horizontal" | "vertical"
const orientations = metadataSpec.props.orientation.values as Orientation[]
const html = (node: React.ReactElement) => renderToStaticMarkup(node)

// Parse the markup, so the tests read the tree instead of matching strings.
function dom(node: React.ReactElement) {
  const host = document.createElement("div")
  host.innerHTML = html(node)
  return host
}

const icon = <CalendarBlankIcon size={16} weight="regular" />

describe("Metadata markup", () => {
  test("a description list: each item is a div with the label in a dt and the value in a dd", () => {
    const host = dom(
      <Metadata>
        <MetadataItem label="Created">Oct 6, 2026</MetadataItem>
        <MetadataItem label="Region">Europe</MetadataItem>
      </Metadata>
    )
    const list = host.querySelector("dl")!
    expect(list.dataset.slot).toBe("metadata")
    const items = [...list.children]
    expect(items.map((i) => i.tagName)).toEqual(["DIV", "DIV"])
    expect(items.map((i) => [...i.children].map((c) => c.tagName))).toEqual([
      ["DT", "DD"],
      ["DT", "DD"],
    ])
    expect(items.map((i) => i.querySelector("dt")!.textContent)).toEqual(["Created", "Region"])
    expect(items.map((i) => i.querySelector("dd")!.textContent)).toEqual(["Oct 6, 2026", "Europe"])
    expect(items.map((i) => (i as HTMLElement).dataset.slot)).toEqual(["metadata-item", "metadata-item"])
    expect(host.querySelector("dt")!.dataset.slot).toBe("metadata-label")
    expect(host.querySelector("dd")!.dataset.slot).toBe("metadata-value")
  })

  test("horizontal is the default, on the list and on every item", () => {
    const host = dom(
      <Metadata>
        <MetadataItem label="Region">Europe</MetadataItem>
      </Metadata>
    )
    expect(host.querySelector("dl")!.dataset.orientation).toBe("horizontal")
    expect(host.querySelector<HTMLElement>("[data-slot=metadata-item]")!.dataset.orientation).toBe("horizontal")
  })

  test("items follow the list's orientation", () => {
    const host = dom(
      <Metadata orientation="vertical">
        <MetadataItem label="Plan">Pro</MetadataItem>
      </Metadata>
    )
    const item = host.querySelector<HTMLElement>("[data-slot=metadata-item]")!
    expect(item.dataset.orientation).toBe("vertical")
    expect(item.className).toBe(metadataItemVariants({ orientation: "vertical", list: "vertical" }))
  })

  test("one item can override the list's orientation", () => {
    const host = dom(
      <Metadata>
        <MetadataItem label="Region">Europe</MetadataItem>
        <MetadataItem label="Description" orientation="vertical">
          A long value.
        </MetadataItem>
      </Metadata>
    )
    const [row, stacked] = host.querySelectorAll<HTMLElement>("[data-slot=metadata-item]")
    expect(row.dataset.orientation).toBe("horizontal")
    expect(stacked.dataset.orientation).toBe("vertical")
    // Under horizontal rows, a vertical item spans both columns.
    expect(stacked.className.split(" ")).toContain("col-span-full")
    expect(stacked.querySelector("dt")!.className).toBe(metadataLabelVariants({ orientation: "vertical" }))
    expect(stacked.querySelector("dd")!.className).toBe(metadataValueVariants({ orientation: "vertical" }))
  })

  test("leadingIcon goes before the label text, hidden from screen readers", () => {
    const host = dom(
      <Metadata>
        <MetadataItem label="Due" leadingIcon={icon}>
          Oct 20, 2026
        </MetadataItem>
      </Metadata>
    )
    const label = host.querySelector("dt")!
    const iconBox = label.querySelector<HTMLElement>("[data-slot=metadata-icon]")!
    expect(iconBox.getAttribute("aria-hidden")).toBe("true")
    expect(iconBox.className).toBe(metadataIconClassName)
    expect(iconBox.querySelector("svg")).not.toBeNull()
    // One box in the dt holds the icon, then the text, so the icon stays level with the first line when it wraps.
    const content = label.querySelector<HTMLElement>("[data-slot=metadata-label-content]")!
    expect(content.className).toBe(metadataLabelContentClassName)
    expect([...content.childNodes].map((n) => (n === iconBox ? "icon" : n.textContent))).toEqual(["icon", "Due"])
    expect(label.textContent).toBe("Due")
  })

  test("without leadingIcon there is no icon box", () => {
    const host = dom(
      <Metadata>
        <MetadataItem label="Due">Oct 20, 2026</MetadataItem>
      </Metadata>
    )
    expect(host.querySelector("[data-slot=metadata-icon]")).toBeNull()
  })

  test("the value takes any components, side by side in the dd", () => {
    const host = dom(
      <Metadata>
        <MetadataItem label="Owner">
          <Avatar alt="" size="sm">
            AL
          </Avatar>
          Ada Lovelace
        </MetadataItem>
        <MetadataItem label="Tags">
          <Badge variant="blue">Design</Badge>
          <Badge variant="purple">Tokens</Badge>
        </MetadataItem>
        <MetadataItem label="Workspace ID">
          <span className="font-mono">ws_4f2a9c</span>
          <Button variant="secondary" size="sm">
            Copy ID
          </Button>
        </MetadataItem>
      </Metadata>
    )
    const [owner, tags, id] = host.querySelectorAll("dd")
    expect(owner.querySelector("[data-slot=avatar]")).not.toBeNull()
    expect(owner.textContent).toContain("Ada Lovelace")
    expect(tags.querySelectorAll("[data-slot=badge]")).toHaveLength(2)
    expect(id.querySelector("button")!.textContent).toBe("Copy ID")
  })

  test("className and other props reach the list and the item", () => {
    const host = dom(
      <Metadata className="grid-cols-3" orientation="vertical" aria-labelledby="facts">
        <MetadataItem label="Plan" className="col-span-2" id="plan">
          Pro
        </MetadataItem>
      </Metadata>
    )
    const list = host.querySelector("dl")!
    expect(list.getAttribute("aria-labelledby")).toBe("facts")
    expect(list.className.split(" ")).toContain("grid-cols-3")
    const item = host.querySelector<HTMLElement>("[data-slot=metadata-item]")!
    expect(item.id).toBe("plan")
    expect(item.className.split(" ")).toContain("col-span-2")
  })

  test("an item outside a Metadata says so", () => {
    expect(() => html(<MetadataItem label="Region">Europe</MetadataItem>)).toThrow("MetadataItem must be inside a Metadata")
  })
})

describe("Metadata layout", () => {
  test("horizontal: labels share the first column, at most 40% wide, and each item is a row on the list's columns", () => {
    expect(metadataVariants({ orientation: "horizontal" }).split(" ")).toEqual(
      expect.arrayContaining(["grid", "grid-cols-[fit-content(40%)_minmax(0,1fr)]"])
    )
    expect(metadataItemVariants({ orientation: "horizontal", list: "horizontal" }).split(" ")).toEqual(
      expect.arrayContaining(["col-span-full", "grid", "grid-cols-subgrid", "items-start"])
    )
  })

  test("vertical: a grid of one column, so grid-cols-* on Metadata lays the items in a row", () => {
    const classes = metadataVariants({ orientation: "vertical" }).split(" ")
    expect(classes).toContain("grid")
    expect(classes.some((c) => c.startsWith("grid-cols-"))).toBe(false)
  })

  test("a horizontal item in a vertical list draws its own two columns", () => {
    expect(metadataItemVariants({ orientation: "horizontal", list: "vertical" }).split(" ")).toEqual(
      expect.arrayContaining(["grid", "grid-cols-[fit-content(40%)_minmax(0,1fr)]", "items-start"])
    )
  })

  test("the value wraps its components onto more lines, and long words break", () => {
    for (const orientation of orientations) {
      expect(metadataValueVariants({ orientation }).split(" ")).toEqual(
        expect.arrayContaining(["flex", "flex-wrap", "items-center", "wrap-anywhere"])
      )
    }
  })
})

describe("Metadata matches components/metadata.spec.json", () => {
  test.each(orientations)("orientation=%s applies every bound token", (orientation) => {
    const split = (s: string) => s.split(/\s+/)
    const label = split(metadataLabelVariants({ orientation }))
    const classes = {
      root: new Set(split(metadataVariants({ orientation }))),
      item: new Set(split(metadataItemVariants({ orientation, list: orientation }))),
      // The dt carries the type and the icon color; the box inside it lays out the icon and the text.
      label: new Set([...label, ...split(metadataLabelContentClassName)]),
      icon: new Set(label),
      value: new Set(split(metadataValueVariants({ orientation }))),
    }
    const missing = bindingsFor(metadataSpec, { orientation })
      .filter((b) => !classes[b.part as keyof typeof classes]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  // Agents copy examples: every one must render a real description list, with every icon at 16px regular.
  for (const example of metadataSpec.examples) {
    test(`${example.title}: renders a dl of dt and dd pairs`, () => {
      const host = document.createElement("div")
      host.innerHTML = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      const items = host.querySelectorAll("dl > [data-slot=metadata-item]")
      expect(items.length).toBeGreaterThan(0)
      for (const item of items) {
        expect([...item.children].map((c) => c.tagName)).toEqual(["DT", "DD"])
        expect(item.querySelector("dt")!.textContent!.trim()).not.toBe("")
        expect(item.querySelector("dd")!.textContent!.trim()).not.toBe("")
      }
      for (const svg of host.querySelectorAll("[data-slot=metadata-icon] svg")) {
        expect(svg.getAttribute("width")).toBe("16")
      }
    })
  }

  test("examples with icons give every label one", () => {
    for (const example of metadataSpec.examples) {
      const items = example.code.match(/<MetadataItem\b[^>]*>/g) ?? []
      const withIcon = items.filter((i) => i.includes("leadingIcon=")).length
      expect([0, items.length], example.title).toContain(withIcon)
    }
  })
})

// Type check only (tsc): an item needs a label and a value.
export function ItemNeedsALabelAndAValue() {
  return (
    <Metadata>
      {/* @ts-expect-error label is required */}
      <MetadataItem>Europe</MetadataItem>
      {/* @ts-expect-error the value (children) is required */}
      <MetadataItem label="Region" />
      <MetadataItem label="Region">Europe</MetadataItem>
    </Metadata>
  )
}
