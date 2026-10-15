// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/rating.spec.json"
import { scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Rating,
  ratingGlyphClassName,
  ratingItemClassName,
  ratingOptionClassName,
  ratingRootClassName,
} from "@/registry/werewolf/ui/rating"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const ratingSpec = spec as ComponentSpec
const html = (node: React.ReactElement) => renderToStaticMarkup(node)

describe("Rating", () => {
  test("renders a named radiogroup with one labeled radio and one star icon per value", () => {
    const out = html(<Rating aria-label="Review score" defaultValue={3} />)
    expect(out).toMatch(/^<div role="radiogroup"[^>]*aria-label="Review score"/)
    expect(out.match(/role="radio"/g)).toHaveLength(5)
    expect(out.match(/data-slot="rating-icon"/g)).toHaveLength(5)
    expect(out).toContain('aria-label="3 of 5 stars"')
    expect(out).toMatch(/role="radio" aria-checked="true"[^>]*value="3"/)
    expect(out).toContain('data-state="checked"')
  })

  test("allowHalf creates half-step radios but keeps one visual star per star", () => {
    const out = html(<Rating aria-label="Your rating" allowHalf defaultValue={2.5} />)
    expect(out.match(/role="radio"/g)).toHaveLength(10)
    expect(out.match(/data-slot="rating-icon"/g)).toHaveLength(5)
    expect(out).toContain('aria-label="2.5 of 5 stars"')
    expect(out).toContain('fill="url(#rf')
    expect(out).toContain('offset="50%"')
  })

  test("each star owns one minimum target cell split into adjacent half-step options", () => {
    const out = html(<Rating aria-label="Your rating" allowHalf />)
    const item = out.match(/<span data-slot="rating-item"[^>]*>/)?.[0] ?? ""
    expect(item).toContain("min-h-(--size-target-min)")
    expect(item).toContain("min-w-(--size-target-min)")
    expect(out.match(/class="[^"]*w-1\/2[^"]*"/g)).toHaveLength(10)
    expect(out.match(/class="[^"]*start-0[^"]*"/g)).toHaveLength(5)
    expect(out.match(/class="[^"]*end-0[^"]*"/g)).toHaveLength(5)
    expect(out).not.toContain("before:min-w-(--size-target-min)")
    expect(out).not.toContain("before:min-h-(--size-target-min)")
  })

  test("rejects an invalid max, an out-of-range value, and a fraction without allowHalf", () => {
    expect(() => html(<Rating aria-label="Score" max={0} />)).toThrow(RangeError)
    expect(() => html(<Rating aria-label="Score" value={6} />)).toThrow(RangeError)
    expect(() => html(<Rating aria-label="Score" defaultValue={2.5} />)).toThrow(RangeError)
  })

  test("half-star fill starts on the right in RTL", () => {
    const out = html(<Rating aria-label="Your rating" allowHalf defaultValue={2.5} dir="rtl" />)
    expect(out).toContain('x1="1" x2="0"')
  })

  test("readOnly becomes a named image with no focusable radio controls", () => {
    const out = html(<Rating aria-label="Reviews" value={4.5} readOnly />)
    expect(out).toContain('role="img"')
    expect(out).toContain('aria-label="Rated 4.5 of 5 stars"')
    expect(out).not.toContain('role="radiogroup"')
    expect(out).not.toContain('role="radio"')
    expect(out).toContain('data-read-only="true"')
  })

  test("localizes value names and allows custom accessible text", () => {
    const vietnamese = html(<Rating aria-label="Đánh giá" allowHalf defaultValue={1.5} locale="vi-VN" />)
    expect(vietnamese).toContain('aria-label="1,5 trên 5 sao"')
    const display = html(<Rating aria-label="Review score" value={4} max={5} readOnly valueText={(value) => `Score ${value}`} />)
    expect(display).toContain('aria-label="Score 4"')
  })

  test("requires a group name and permits an aria-labelledby name", () => {
    const named = <Rating aria-label="Score" defaultValue={0} />
    const labelled = <Rating aria-labelledby="score-label" defaultValue={0} />
    // @ts-expect-error every radio group must have an accessible name
    const unnamed = <Rating defaultValue={0} />
    expect(named).toBeTruthy()
    expect(labelled).toBeTruthy()
    expect(unnamed).toBeTruthy()
  })

  test("selecting another option calls onValueChange, but the current value cannot clear itself", async () => {
    const values: number[] = []
    const container = document.createElement("div")
    document.body.append(container)
    const root: Root = createRoot(container)
    try {
      await act(async () => root.render(<Rating aria-label="Score" defaultValue={3} onValueChange={(value) => values.push(value)} />))
      const selected = container.querySelector<HTMLButtonElement>('[role="radio"][aria-checked="true"]')!
      await act(async () => selected.click())
      expect(container.querySelector('[role="radio"][aria-checked="true"]')?.getAttribute("value")).toBe("3")
      expect(values).toEqual([])
      await act(async () => container.querySelector<HTMLButtonElement>('[role="radio"][value="4"]')!.click())
      expect(values).toEqual([4])
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })

  test("clicking either half or full region selects that radio value", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root: Root = createRoot(container)
    try {
      await act(async () => root.render(<Rating aria-label="Score" allowHalf defaultValue={2} />))
      await act(async () => container.querySelector<HTMLButtonElement>('[role="radio"][value="2.5"]')!.click())
      expect(container.querySelector('[role="radio"][aria-checked="true"]')?.getAttribute("value")).toBe("2.5")
      await act(async () => container.querySelector<HTMLButtonElement>('[role="radio"][value="3"]')!.click())
      expect(container.querySelector('[role="radio"][aria-checked="true"]')?.getAttribute("value")).toBe("3")
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })

  test("arrow keys move by half steps when allowHalf is enabled", async () => {
    const values: number[] = []
    const container = document.createElement("div")
    document.body.append(container)
    const root: Root = createRoot(container)
    try {
      await act(async () => root.render(<Rating aria-label="Score" allowHalf defaultValue={2.5} onValueChange={(value) => values.push(value)} />))
      const selected = container.querySelector<HTMLButtonElement>('[role="radio"][aria-checked="true"]')!
      selected.focus()
      await act(async () => selected.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })))
      expect(values).toEqual([3])
      expect(container.querySelector('[role="radio"][aria-checked="true"]')?.getAttribute("value")).toBe("3")
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })

  test("Home and End move focus to the new value when controlled", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root: Root = createRoot(container)
    function Controlled() {
      const [value, setValue] = React.useState(3)
      return <Rating aria-label="Score" value={value} onValueChange={setValue} />
    }
    try {
      await act(async () => root.render(<Controlled />))
      const selected = container.querySelector<HTMLButtonElement>('[role="radio"][value="3"]')!
      selected.focus()
      await act(async () => {
        selected.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }))
        await new Promise((resolve) => setTimeout(resolve, 0))
      })
      expect(document.activeElement?.getAttribute("value")).toBe("5")
      expect(document.activeElement?.getAttribute("aria-checked")).toBe("true")
      await act(async () => {
        document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true, cancelable: true }))
        await new Promise((resolve) => setTimeout(resolve, 0))
      })
      expect(document.activeElement?.getAttribute("value")).toBe("1")
      expect(document.activeElement?.getAttribute("aria-checked")).toBe("true")
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })

  test("Home and End select the lowest and highest allowed values", async () => {
    const values: number[] = []
    const container = document.createElement("div")
    document.body.append(container)
    const root: Root = createRoot(container)
    try {
      await act(async () => root.render(<Rating aria-label="Score" allowHalf defaultValue={2.5} onValueChange={(value) => values.push(value)} />))
      const selected = container.querySelector<HTMLButtonElement>('[role="radio"][aria-checked="true"]')!
      selected.focus()
      await act(async () => {
        selected.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }))
        await new Promise((resolve) => setTimeout(resolve, 0))
      })
      expect(values).toEqual([0.5])
      expect(container.querySelector('[role="radio"][aria-checked="true"]')?.getAttribute("value")).toBe("0.5")
      expect(document.activeElement).toBe(container.querySelector('[role="radio"][value="0.5"]'))
      expect([...container.querySelectorAll('[role="radio"]')].filter((radio) => radio.getAttribute("tabindex") === "0").map((radio) => radio.getAttribute("value"))).toEqual(["0.5"])

      const lowest = container.querySelector<HTMLButtonElement>('[role="radio"][aria-checked="true"]')!
      await act(async () => {
        lowest.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }))
        await new Promise((resolve) => setTimeout(resolve, 0))
      })
      expect(values).toEqual([0.5, 5])
      expect(container.querySelector('[role="radio"][aria-checked="true"]')?.getAttribute("value")).toBe("5")
      expect(document.activeElement).toBe(container.querySelector('[role="radio"][value="5"]'))
      expect([...container.querySelectorAll('[role="radio"]')].filter((radio) => radio.getAttribute("tabindex") === "0").map((radio) => radio.getAttribute("value"))).toEqual(["5"])
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })

  test("modifier shortcuts do not change the rating", async () => {
    const values: number[] = []
    const container = document.createElement("div")
    document.body.append(container)
    const root: Root = createRoot(container)
    try {
      await act(async () => root.render(<Rating aria-label="Score" allowHalf defaultValue={2.5} onValueChange={(value) => values.push(value)} />))
      const selected = container.querySelector<HTMLButtonElement>('[role="radio"][aria-checked="true"]')!
      selected.focus()
      for (const modifier of ["shiftKey", "ctrlKey", "altKey", "metaKey"] as const) {
        await act(async () => {
          selected.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true, [modifier]: true }))
          selected.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true, [modifier]: true }))
          await new Promise((resolve) => setTimeout(resolve, 0))
        })
        expect(document.activeElement).toBe(selected)
      }
      expect(values).toEqual([])
      expect(container.querySelector('[role="radio"][aria-checked="true"]')?.getAttribute("value")).toBe("2.5")
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })

  test("hover previews stars without committing a value", async () => {
    const values: number[] = []
    const container = document.createElement("div")
    document.body.append(container)
    const root: Root = createRoot(container)
    try {
      await act(async () => root.render(<Rating aria-label="Score" allowHalf defaultValue={2} onValueChange={(value) => values.push(value)} />))
      const halfOption = container.querySelector<HTMLButtonElement>('[role="radio"][value="3.5"]')!
      await act(async () => halfOption.dispatchEvent(new MouseEvent("pointerover", { bubbles: true })))
      expect(container.querySelector('[data-slot="rating-item"][data-state="hovered"]')).not.toBeNull()
      expect(container.querySelector('[data-slot="rating-item"][data-state="checkedhover"]')).not.toBeNull()
      expect(container.querySelector('[role="radio"][aria-checked="true"]')?.getAttribute("value")).toBe("2")
      expect(values).toEqual([])
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })

  test("hovering below the selected value removes preview fill from higher stars", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root: Root = createRoot(container)
    try {
      await act(async () => root.render(<Rating aria-label="Score" allowHalf defaultValue={4} />))
      const halfOption = container.querySelector<HTMLButtonElement>('[role="radio"][value="2.5"]')!
      await act(async () => halfOption.dispatchEvent(new MouseEvent("pointerover", { bubbles: true })))
      const stars = container.querySelectorAll<HTMLElement>('[data-slot="rating-item"]')
      expect(stars[2].getAttribute("data-state")).toBe("checkedhover")
      expect(stars[3].getAttribute("data-state")).toBe("default")
      expect(stars[3].querySelector("svg")?.classList.contains("stroke-icon-secondary")).toBe(true)
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })

  test("disabled blocks input and form metadata reaches the radio group", () => {
    const out = html(
      <form>
        <Rating aria-label="Score" name="score" required disabled defaultValue={2} />
      </form>
    )
    expect(out).toContain('data-disabled=""')
    expect(out).toContain('aria-required="true"')
    expect(out).toContain('name="score"')
    expect(out).toContain('data-disabled=""')
  })

  test("every example renders through the docs scope", () => {
    for (const example of ratingSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      expect(out, example.title).toContain(example.title === "Display" ? 'role="img"' : 'role="radiogroup"')
    }
  })
})

describe("Rating matches components/rating.spec.json", () => {
  test("every bound token appears on its declared part", () => {
    const byPart: Record<string, Set<string>> = {
      root: new Set(ratingRootClassName.split(/\s+/)),
      item: new Set([...ratingItemClassName.split(/\s+/), ...ratingOptionClassName.split(/\s+/)]),
      glyph: new Set(ratingGlyphClassName.split(/\s+/)),
      hitArea: new Set(ratingItemClassName.split(/\s+/)),
    }
    const missing = bindingsFor(ratingSpec, {})
      .filter((binding) => !byPart[binding.part]?.has(binding.className))
      .map((binding) => `${binding.scope} ${binding.part}.${binding.property} = ${binding.token} (expected class ${binding.className})`)
    expect(missing).toEqual([])
  })
})
