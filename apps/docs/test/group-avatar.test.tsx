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
  test("is one named image the size of an Avatar, not clipped to a circle", () => {
    const out = dom(<GroupAvatar alt="Design team" members={members(2)} />)
    const root = out.querySelector('[data-slot="group-avatar"]')!
    expect(root.getAttribute("role")).toBe("img")
    expect(root.getAttribute("aria-label")).toBe("Design team")
    expect(root.className).toContain("size-8")
    expect(root.className).toContain("relative")
    expect(root.className).not.toContain("overflow-hidden")
    expect(out.querySelector('[data-slot="avatar-stack"]')).toBeNull()
    const hidden = dom(<GroupAvatar alt="" members={members(2)} />).querySelector('[data-slot="group-avatar"]')!
    expect(hidden.getAttribute("aria-hidden")).toBe("true")
  })

  test("members are round circles that overlap, each cut out by a ring", () => {
    const layout = (count: number) => tiles(dom(<GroupAvatar alt="Group" members={members(count)} />))
    const one = layout(1)
    expect(one).toHaveLength(1)
    expect(one[0].className).toContain("size-full")
    expect(one[0].className).toContain("text-sm")
    expect(one[0].className).not.toContain("shadow-")
    for (const count of [2, 3, 4]) {
      for (const tile of layout(count)) {
        expect(tile.className).toContain("absolute")
        expect(tile.className).toContain("rounded-full")
        expect(tile.className).toContain("var(--ring-offset-color")
        expect(tile.className).not.toContain("size-8")
      }
    }
    // Two corner to corner, larger than half so they overlap.
    expect(layout(2).map((tile) => tile.className.match(/(top|bottom)-0 (start|end)-0 size-\[64%\]/)?.[0])).toEqual([
      "top-0 start-0 size-[64%]",
      "bottom-0 end-0 size-[64%]",
    ])
    // Three in a triangle, the first centered on top.
    expect(layout(3)[0].className).toContain("start-[22%]")
    const four = layout(4)
    expect(four.map((tile) => tile.className.match(/(top|bottom)-0 (start|end)-0/)?.[0])).toEqual([
      "top-0 start-0",
      "top-0 end-0",
      "bottom-0 start-0",
      "bottom-0 end-0",
    ])
    expect(four.every((tile) => tile.className.includes("size-[56%]"))).toBe(true)
    expect(four.map((tile) => tile.textContent)).toEqual(["L", "A", "M", "B"])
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

  test("in the 24px square, small circles show color only", () => {
    expect(tiles(dom(<GroupAvatar alt="Group" size="sm" members={members(3)} />)).map((t) => t.textContent)).toEqual(["", "", ""])
    expect(tiles(dom(<GroupAvatar alt="Group" size="sm" members={members(1)} />))[0].textContent).toBe("L")
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const out = dom(<GroupAvatar alt="Group" members={members(6)} />)
    const root = out.querySelector('[data-slot="group-avatar"]')!
    const tile = out.querySelector('[data-slot="group-avatar-tile"]')!
    const more = out.querySelector('[data-more]')!
    for (const binding of bindingsFor(groupSpec, {})) {
      if (binding.part === "ring") continue
      if (binding.part === "root") {
        expect(root.classList.contains(binding.className), binding.className).toBe(true)
      } else if (binding.part === "tile") {
        expect(tile.classList.contains(binding.className), binding.className).toBe(true)
      } else if (binding.part === "more") {
        const target = binding.property === "font-family" || binding.property === "font-weight" ? root : more
        expect(target.classList.contains(binding.className), binding.className).toBe(true)
      }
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
