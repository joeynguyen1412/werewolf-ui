// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/avatar-stack.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { AvatarStack } from "@/registry/werewolf/ui/avatar-stack"

const stackSpec = spec as ComponentSpec
const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}
const people = (count: number, size?: "sm" | "lg") =>
  ["LT", "AP", "M", "B", "H"].slice(0, count).map((initials) => (
    <Avatar key={initials} alt="" size={size}>
      {initials}
    </Avatar>
  ))

describe("AvatarStack", () => {
  test("lays out last to first, so the first avatar is painted on top, and folds the rest into +N", () => {
    const out = dom(<AvatarStack max={3}>{people(5)}</AvatarStack>)
    const root = out.querySelector('[data-slot="avatar-stack"]')!
    expect(root.className).toContain("flex-row-reverse")
    const items = [...root.querySelectorAll('[data-slot="avatar-stack-item"]')]
    expect(items.map((item) => item.textContent)).toEqual(["+2", "M", "AP", "LT"])
    expect(items[0].querySelector('[data-slot="avatar-stack-more"]')).not.toBeNull()
  })

  test("no +N while everyone fits", () => {
    const out = dom(<AvatarStack>{people(3)}</AvatarStack>)
    expect(out.querySelector('[data-slot="avatar-stack-more"]')).toBeNull()
    expect(out.querySelectorAll('[data-slot="avatar-stack-item"]')).toHaveLength(3)
  })

  test("each avatar is cut out by a ring in the color behind the stack, never a fixed color", () => {
    const item = dom(<AvatarStack>{people(2)}</AvatarStack>).querySelector('[data-slot="avatar-stack-item"]')!
    expect(item.className).toContain("shadow-[0_0_0_var(--spacing-2xs)_var(--ring-offset-color,var(--color-background-page))]")
    expect(item.className).toContain("first:me-0")
  })

  test("the overlap and the +N circle follow the avatars' size", () => {
    const small = dom(<AvatarStack max={1}>{people(2, "sm")}</AvatarStack>)
    expect(small.querySelector('[data-slot="avatar-stack"]')?.getAttribute("data-size")).toBe("sm")
    expect(small.querySelector('[data-slot="avatar-stack-item"]')?.className).toContain("-me-xs")
    expect(small.querySelector('[data-slot="avatar-stack-more"]')?.className).toContain("size-6")
    const forced = dom(<AvatarStack size="lg">{people(2)}</AvatarStack>)
    expect(forced.querySelector('[data-slot="avatar-stack"]')?.getAttribute("data-size")).toBe("lg")
  })

  test("with label it is one named image; without it, hidden from screen readers", () => {
    const named = dom(<AvatarStack label="Linh and An">{people(2)}</AvatarStack>).querySelector('[data-slot="avatar-stack"]')!
    expect(named.getAttribute("role")).toBe("img")
    expect(named.getAttribute("aria-label")).toBe("Linh and An")
    const hidden = dom(<AvatarStack>{people(2)}</AvatarStack>).querySelector('[data-slot="avatar-stack"]')!
    expect(hidden.getAttribute("aria-hidden")).toBe("true")
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const out = dom(<AvatarStack>{people(2)}</AvatarStack>)
    for (const size of ["sm", "md", "lg"]) {
      const webBindings = bindingsFor(stackSpec, { size }).filter((b) => b.part !== "ring" && b.part !== "more" && b.part !== "root")
      for (const binding of webBindings) {
        expect(out.querySelector('[data-slot="avatar-stack-item"]')?.classList.contains(binding.className), binding.className).toBe(true)
      }
    }
  })

  test("the native-only parts carry the ring from a token", () => {
    const native = bindingsFor(stackSpec, { size: "md" }).filter((b) => b.part === "ring" || b.part === "more" || b.part === "root")
    expect(native.some((b) => b.part === "ring" && b.className.includes("background-page"))).toBe(true)
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('data-slot="avatar-stack"')
      expect(out).not.toContain("undefined")
    })
  }

  test("the preview prints size on the avatars only", () => {
    const defaults = defaultValues(controlsFor(stackSpec))
    expect(defaults.size).toBe("md")
    const code = previewCode(previewTree(stackSpec, { ...defaults, size: "sm", people: "5" }))
    expect(code).toContain('<AvatarStack label="Linh, An and Minh">')
    expect(code).toContain('<Avatar alt="" color="blue" size="sm">')
  })
})
