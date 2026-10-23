// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/group-avatar.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { GroupAvatar } from "@/registry/werewolf/ui/group-avatar"

const groupSpec = spec as ComponentSpec
const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}
const members = (count: number) => ["Linh", "An", "Minh", "Bao", "Hoa", "Khoa"].slice(0, count).map((name) => ({ name }))
const tiles = (out: ParentNode) => [...out.querySelectorAll('[data-slot="group-avatar-tile"]')]

describe("GroupAvatar", () => {
  test("is one named image the size of an Avatar, split instead of stacked", () => {
    const out = dom(<GroupAvatar alt="Design team" members={members(2)} />)
    const root = out.querySelector('[data-slot="group-avatar"]')!
    expect(root.getAttribute("role")).toBe("img")
    expect(root.getAttribute("aria-label")).toBe("Design team")
    expect(root.className).toContain("size-8")
    expect(root.className).toContain("rounded-full")
    expect(root.className).toContain("overflow-hidden")
    expect(out.querySelector('[data-slot="avatar-stack"]')).toBeNull()
    const hidden = dom(<GroupAvatar alt="" members={members(2)} />).querySelector('[data-slot="group-avatar"]')!
    expect(hidden.getAttribute("aria-hidden")).toBe("true")
  })

  test("one fills, two split in halves, three take a half and two quarters, four take quarters", () => {
    const layout = (count: number) => {
      const root = dom(<GroupAvatar alt="Group" members={members(count)} />).querySelector('[data-slot="group-avatar"]')!
      return { count: root.getAttribute("data-count"), className: root.className, tiles: tiles(root) }
    }
    expect(layout(1).tiles).toHaveLength(1)
    expect(layout(1).tiles[0].className).toContain("text-sm")
    expect(layout(2).className).toContain("grid-cols-2")
    expect(layout(2).className).not.toContain("grid-rows-2")
    const three = layout(3)
    expect(three.className).toContain("grid-rows-2")
    expect(three.tiles[0].className).toContain("row-span-2")
    expect(three.tiles[1].className).not.toContain("row-span-2")
    expect(layout(4).tiles.map((tile) => tile.textContent)).toEqual(["L", "A", "M", "B"])
  })

  test("past four members, three show and the last tile counts the rest", () => {
    const six = tiles(dom(<GroupAvatar alt="Company" size="lg" members={members(6)} />))
    expect(six.map((tile) => tile.textContent)).toEqual(["L", "A", "M", "+3"])
    expect(six[3].hasAttribute("data-more")).toBe(true)
    expect(tiles(dom(<GroupAvatar alt="Company" members={members(6)} />)).at(-1)?.textContent).toBe("3")
    const many = Array.from({ length: 20 }, (_, i) => ({ name: `P${i}` }))
    expect(tiles(dom(<GroupAvatar alt="All" size="lg" members={many} />)).at(-1)?.textContent).toBe("9+")
    expect(tiles(dom(<GroupAvatar alt="All" members={many} />)).at(-1)?.textContent).toBe("+")
  })

  test("tiles take each member's color, photo or initials, with default hues in order", () => {
    const out = dom(
      <GroupAvatar
        alt="Group"
        members={[{ name: "linh", initials: "LT", color: "pink" }, { name: "An", src: "/an.jpg" }, { name: "Minh" }]}
      />
    )
    const [linh, an, minh] = tiles(out)
    expect(linh.textContent).toBe("L")
    expect(linh.className).toContain("bg-background-pink")
    expect(an.querySelector("img")?.getAttribute("alt")).toBe("")
    expect(minh.className).toContain("bg-background-purple")
  })

  test("letters sit toward the center, so the round edge never cuts them", () => {
    const four = tiles(dom(<GroupAvatar alt="Group" members={members(4)} />))
    expect(four.map((tile) => tile.className.match(/items-(end|start) justify-(end|start)/)?.[0])).toEqual([
      "items-end justify-end",
      "items-end justify-start",
      "items-start justify-end",
      "items-start justify-start",
    ])
    const two = tiles(dom(<GroupAvatar alt="Group" members={members(2)} />))
    expect(two[0].className).toContain("justify-end")
    expect(two[1].className).toContain("justify-start")
  })

  test("in the 24px circle, split tiles show color only", () => {
    expect(tiles(dom(<GroupAvatar alt="Group" size="sm" members={members(3)} />)).map((t) => t.textContent)).toEqual(["", "", ""])
    expect(tiles(dom(<GroupAvatar alt="Group" size="sm" members={members(1)} />))[0].textContent).toBe("L")
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const out = dom(<GroupAvatar alt="Group" members={members(2)} />)
    const parts: Record<string, string> = { root: "group-avatar", tile: "group-avatar-tile" }
    for (const binding of bindingsFor(groupSpec, {})) {
      expect(out.querySelector(`[data-slot="${parts[binding.part]}"]`)?.classList.contains(binding.className), binding.className).toBe(true)
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('data-slot="group-avatar"')
      expect(out).not.toContain("undefined")
    })
  }

  test("the preview code declares the members it reads", () => {
    const code = previewCode(previewTree(groupSpec, defaultValues(controlsFor(groupSpec))))
    expect(code).toContain('const designTeam = [{ name: "Linh Tran" }, { name: "An Pham" }')
    expect(code).toContain("members={designTeam}")
  })
})
