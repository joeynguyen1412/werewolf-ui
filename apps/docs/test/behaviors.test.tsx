// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import {
  matchTypeahead,
  moveGridIndex,
  moveIndex,
  stepValue,
  useListNavigation,
  useRovingFocus,
  useTypeahead,
} from "@/registry/werewolf/lib/behaviors"
import { expectEscapeRestoresFocus, expectTypeahead } from "./helpers/keyboard"

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe("moveIndex", () => {
  test("vertical lists use Up and Down and ignore Left and Right", () => {
    expect(moveIndex(1, 4, "ArrowDown")).toBe(2)
    expect(moveIndex(1, 4, "ArrowUp")).toBe(0)
    expect(moveIndex(1, 4, "ArrowRight")).toBeNull()
    expect(moveIndex(1, 4, "ArrowLeft")).toBeNull()
  })

  test("horizontal lists use Left and Right and ignore Up and Down", () => {
    expect(moveIndex(1, 4, "ArrowRight", { orientation: "horizontal" })).toBe(
      2,
    )
    expect(moveIndex(1, 4, "ArrowLeft", { orientation: "horizontal" })).toBe(0)
    expect(
      moveIndex(1, 4, "ArrowDown", { orientation: "horizontal" }),
    ).toBeNull()
  })

  test("both orientations take all four arrows", () => {
    const both = { orientation: "both" } as const
    expect(moveIndex(1, 4, "ArrowDown", both)).toBe(2)
    expect(moveIndex(1, 4, "ArrowRight", both)).toBe(2)
    expect(moveIndex(1, 4, "ArrowUp", both)).toBe(0)
    expect(moveIndex(1, 4, "ArrowLeft", both)).toBe(0)
  })

  test("Right and Left swap under rtl, Up and Down do not", () => {
    const rtl = { orientation: "both", dir: "rtl" } as const
    expect(moveIndex(1, 4, "ArrowRight", rtl)).toBe(0)
    expect(moveIndex(1, 4, "ArrowLeft", rtl)).toBe(2)
    expect(moveIndex(1, 4, "ArrowDown", rtl)).toBe(2)
  })

  test("Home and End jump to the ends", () => {
    expect(moveIndex(2, 5, "Home")).toBe(0)
    expect(moveIndex(2, 5, "End")).toBe(4)
  })

  test("stops at the ends without loop and wraps with loop", () => {
    expect(moveIndex(3, 4, "ArrowDown")).toBe(3)
    expect(moveIndex(0, 4, "ArrowUp")).toBe(0)
    expect(moveIndex(3, 4, "ArrowDown", { loop: true })).toBe(0)
    expect(moveIndex(0, 4, "ArrowUp", { loop: true })).toBe(3)
  })

  test("with nothing current, Down starts at the first and Up at the last", () => {
    expect(moveIndex(-1, 4, "ArrowDown")).toBe(0)
    expect(moveIndex(-1, 4, "ArrowUp")).toBe(3)
  })

  test("skips disabled indexes, including at the ends and across the wrap", () => {
    const disabled = (index: number) => index === 1 || index === 3
    expect(moveIndex(0, 5, "ArrowDown", { disabled })).toBe(2)
    expect(moveIndex(4, 5, "ArrowUp", { disabled })).toBe(2)
    expect(moveIndex(4, 5, "ArrowDown", { disabled, loop: true })).toBe(0)
    expect(moveIndex(2, 5, "Home", { disabled: (index) => index < 2 })).toBe(2)
    expect(moveIndex(2, 5, "End", { disabled: (index) => index > 2 })).toBe(2)
  })

  test("stays put when every other index is disabled", () => {
    expect(
      moveIndex(1, 3, "ArrowDown", {
        disabled: (index) => index !== 1,
        loop: true,
      }),
    ).toBe(1)
  })

  test("PageUp and PageDown need a pageSize and clamp", () => {
    expect(moveIndex(0, 30, "PageDown")).toBeNull()
    expect(moveIndex(0, 30, "PageDown", { pageSize: 10 })).toBe(10)
    expect(moveIndex(25, 30, "PageDown", { pageSize: 10 })).toBe(29)
    expect(moveIndex(5, 30, "PageUp", { pageSize: 10 })).toBe(0)
  })

  test("returns null for other keys and for an empty list", () => {
    expect(moveIndex(0, 4, "Enter")).toBeNull()
    expect(moveIndex(0, 4, "a")).toBeNull()
    expect(moveIndex(0, 0, "ArrowDown")).toBeNull()
    expect(moveIndex(0, 0, "Home")).toBeNull()
  })
})

describe("moveGridIndex", () => {
  test("Left and Right move inside the flow and flip under rtl", () => {
    expect(moveGridIndex(4, 10, 4, "ArrowRight")).toBe(5)
    expect(moveGridIndex(4, 10, 4, "ArrowLeft")).toBe(3)
    expect(moveGridIndex(4, 10, 4, "ArrowRight", { dir: "rtl" })).toBe(3)
    expect(moveGridIndex(4, 10, 4, "ArrowLeft", { dir: "rtl" })).toBe(5)
  })

  test("Up and Down move by a row", () => {
    expect(moveGridIndex(1, 10, 4, "ArrowDown")).toBe(5)
    expect(moveGridIndex(5, 10, 4, "ArrowUp")).toBe(1)
  })

  test("Down from a row above a short last row lands on the last item", () => {
    expect(moveGridIndex(3, 10, 4, "ArrowDown")).toBe(7)
    expect(moveGridIndex(7, 10, 4, "ArrowDown")).toBe(9)
    expect(moveGridIndex(6, 10, 4, "ArrowDown")).toBe(9)
  })

  test("edges stop without loop", () => {
    expect(moveGridIndex(9, 10, 4, "ArrowRight")).toBe(9)
    expect(moveGridIndex(0, 10, 4, "ArrowLeft")).toBe(0)
    expect(moveGridIndex(1, 10, 4, "ArrowUp")).toBe(1)
    expect(moveGridIndex(9, 10, 4, "ArrowDown")).toBe(9)
  })

  test("loop wraps both axes, and Up lands in the short last row", () => {
    expect(moveGridIndex(9, 10, 4, "ArrowRight", { loop: true })).toBe(0)
    expect(moveGridIndex(0, 10, 4, "ArrowLeft", { loop: true })).toBe(9)
    expect(moveGridIndex(9, 10, 4, "ArrowDown", { loop: true })).toBe(1)
    expect(moveGridIndex(3, 10, 4, "ArrowUp", { loop: true })).toBe(9)
    expect(moveGridIndex(1, 10, 4, "ArrowUp", { loop: true })).toBe(9)
  })

  test("Home and End go to the ends", () => {
    expect(moveGridIndex(5, 10, 4, "Home")).toBe(0)
    expect(moveGridIndex(5, 10, 4, "End")).toBe(9)
  })

  test("skips disabled cells", () => {
    const disabled = (index: number) => index === 5
    expect(moveGridIndex(1, 12, 4, "ArrowDown", { disabled })).toBe(9)
    expect(moveGridIndex(4, 12, 4, "ArrowRight", { disabled })).toBe(6)
  })

  test("returns null for other keys", () => {
    expect(moveGridIndex(0, 10, 4, "Enter")).toBeNull()
    expect(moveGridIndex(0, 0, 4, "ArrowDown")).toBeNull()
  })
})

describe("stepValue", () => {
  const options = { min: 10, max: 90, step: 5, largeStep: 20 }

  test("arrows step by orientation and clamp", () => {
    expect(stepValue(50, "ArrowRight", options)).toBe(55)
    expect(stepValue(50, "ArrowLeft", options)).toBe(45)
    expect(stepValue(88, "ArrowRight", options)).toBe(90)
    expect(stepValue(12, "ArrowLeft", options)).toBe(10)
    expect(stepValue(50, "ArrowDown", options)).toBeNull()
  })

  test("vertical reads Down as forward", () => {
    expect(
      stepValue(50, "ArrowDown", { ...options, orientation: "vertical" }),
    ).toBe(55)
    expect(
      stepValue(50, "ArrowUp", { ...options, orientation: "vertical" }),
    ).toBe(45)
    expect(
      stepValue(50, "ArrowRight", { ...options, orientation: "vertical" }),
    ).toBeNull()
  })

  test("rtl swaps the horizontal arrows", () => {
    expect(stepValue(50, "ArrowRight", { ...options, dir: "rtl" })).toBe(45)
    expect(stepValue(50, "ArrowLeft", { ...options, dir: "rtl" })).toBe(55)
  })

  test("Home and End go to min and max", () => {
    expect(stepValue(50, "Home", options)).toBe(10)
    expect(stepValue(50, "End", options)).toBe(90)
  })

  test("PageUp and PageDown take the large step only when given, and clamp", () => {
    expect(stepValue(50, "PageUp", options)).toBe(70)
    expect(stepValue(50, "PageDown", options)).toBe(30)
    expect(stepValue(80, "PageUp", options)).toBe(90)
    expect(stepValue(50, "PageUp", { min: 10, max: 90, step: 5 })).toBeNull()
  })

  test("other keys are not handled", () => {
    expect(stepValue(50, "Enter", options)).toBeNull()
  })
})

describe("matchTypeahead", () => {
  const labels = ["Alder", "Aspen", "Birch", "Bramble", "Cedar"]
  const label = (index: number) => labels[index]

  test("one letter finds the next label after the current one, case-insensitively", () => {
    expect(matchTypeahead("b", 0, 5, label)).toBe(2)
    expect(matchTypeahead("B", 2, 5, label)).toBe(3)
    expect(matchTypeahead("c", 0, 5, label)).toBe(4)
  })

  test("a longer prefix matches from the current label", () => {
    expect(matchTypeahead("al", 0, 5, label)).toBe(0)
    expect(matchTypeahead("as", 0, 5, label)).toBe(1)
    expect(matchTypeahead("br", 2, 5, label)).toBe(3)
  })

  test("a repeated letter cycles through labels with that initial and wraps", () => {
    expect(matchTypeahead("aa", 0, 5, label)).toBe(1)
    expect(matchTypeahead("aa", 1, 5, label)).toBe(0)
    expect(matchTypeahead("bbb", 3, 5, label)).toBe(2)
  })

  test("returns null with no match, an empty buffer or no items", () => {
    expect(matchTypeahead("z", 0, 5, label)).toBeNull()
    expect(matchTypeahead("", 0, 5, label)).toBeNull()
    expect(matchTypeahead("a", 0, 0, label)).toBeNull()
  })
})

let host: HTMLDivElement
let root: Root
beforeEach(() => {
  host = document.createElement("div")
  document.body.append(host)
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  vi.useRealTimers()
})

function press(element: Element, key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  act(() => {
    element.dispatchEvent(event)
  })
  return event
}

describe("useRovingFocus", () => {
  function Row({
    disabled,
    dir,
  }: {
    disabled?: (index: number) => boolean
    dir?: "ltr" | "rtl"
  }) {
    const roving = useRovingFocus({ count: 4, disabled, dir })
    return (
      <div>
        {[0, 1, 2, 3].map((index) => (
          <button
            key={index}
            type="button"
            disabled={disabled?.(index)}
            data-testid={index}
            {...roving.getItemProps(index)}
          />
        ))}
      </div>
    )
  }
  const buttons = () => [...host.querySelectorAll("button")]

  test("exactly one item holds the tab stop", async () => {
    await act(async () => root.render(<Row />))
    expect(buttons().map((b) => b.tabIndex)).toEqual([0, -1, -1, -1])
  })

  test("arrows move focus and the tab stop, Home and End jump, and the ends wrap", async () => {
    await act(async () => root.render(<Row />))
    act(() => buttons()[0].focus())
    expect(press(buttons()[0], "ArrowRight").defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(buttons()[1])
    expect(buttons().map((b) => b.tabIndex)).toEqual([-1, 0, -1, -1])
    press(buttons()[1], "End")
    expect(document.activeElement).toBe(buttons()[3])
    press(buttons()[3], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[0])
    press(buttons()[0], "ArrowLeft")
    expect(document.activeElement).toBe(buttons()[3])
    press(buttons()[3], "Home")
    expect(document.activeElement).toBe(buttons()[0])
  })

  test("rtl flips Left and Right", async () => {
    await act(async () => root.render(<Row dir="rtl" />))
    act(() => buttons()[1].focus())
    press(buttons()[1], "ArrowLeft")
    expect(document.activeElement).toBe(buttons()[2])
  })

  test("unhandled keys are not prevented", async () => {
    await act(async () => root.render(<Row />))
    act(() => buttons()[0].focus())
    expect(press(buttons()[0], "ArrowDown").defaultPrevented).toBe(false)
    expect(press(buttons()[0], "a").defaultPrevented).toBe(false)
  })

  test("focusing an item makes it the tab stop, and disabled items are skipped", async () => {
    const disabled = (index: number) => index === 1
    await act(async () => root.render(<Row disabled={disabled} />))
    act(() => buttons()[2].focus())
    expect(buttons().map((b) => b.tabIndex)).toEqual([-1, -1, 0, -1])
    press(buttons()[0], "ArrowRight")
    expect(document.activeElement).toBe(buttons()[2])
  })

  test("the tab stop falls to the first enabled item when the active one is disabled", async () => {
    await act(async () =>
      root.render(<Row disabled={(index) => index === 0} />),
    )
    expect(buttons().map((b) => b.tabIndex)).toEqual([-1, 0, -1, -1])
  })
})

describe("useListNavigation", () => {
  const items = [{ value: "a" }, { value: "b" }, { value: "c" }]
  let latest: ReturnType<typeof useListNavigation>
  function Harness({ loop, homeEnd }: { loop?: boolean; homeEnd?: boolean }) {
    const [highlighted, setHighlighted] = React.useState<string | null>("a")
    latest = useListNavigation({
      items,
      highlighted,
      onHighlight: setHighlighted,
      loop,
      homeEnd,
    })
    return (
      <div onKeyDown={latest.onKeyDown}>
        <input aria-activedescendant={latest.activeDescendant} />
        {items.map((item) => (
          <span
            key={item.value}
            role="option"
            {...latest.getOptionProps(item.value)}
          />
        ))}
      </div>
    )
  }
  const input = () => host.querySelector("input")!
  const highlightedValue = () =>
    host.querySelector("[data-highlighted]")?.getAttribute("id")

  test("arrows move the highlight and the active descendant", async () => {
    await act(async () => root.render(<Harness />))
    const options = [...host.querySelectorAll('[role="option"]')]
    expect(input().getAttribute("aria-activedescendant")).toBe(options[0].id)
    expect(press(input(), "ArrowDown").defaultPrevented).toBe(true)
    expect(highlightedValue()).toBe(options[1].id)
    expect(input().getAttribute("aria-activedescendant")).toBe(options[1].id)
    expect(options[1].getAttribute("aria-selected")).toBe("true")
    expect(options[0].getAttribute("aria-selected")).toBe("false")
  })

  test("stops at the ends without loop and wraps with loop", async () => {
    await act(async () => root.render(<Harness />))
    const options = [...host.querySelectorAll('[role="option"]')]
    press(input(), "ArrowUp")
    expect(highlightedValue()).toBe(options[0].id)
    await act(async () => root.render(<Harness loop />))
    press(input(), "ArrowUp")
    expect(highlightedValue()).toBe(options[2].id)
  })

  test("Home and End jump unless turned off", async () => {
    await act(async () => root.render(<Harness />))
    const options = [...host.querySelectorAll('[role="option"]')]
    press(input(), "End")
    expect(highlightedValue()).toBe(options[2].id)
    press(input(), "Home")
    expect(highlightedValue()).toBe(options[0].id)
    await act(async () => root.render(<Harness homeEnd={false} />))
    expect(press(input(), "End").defaultPrevented).toBe(false)
  })

  test("other keys are not prevented", async () => {
    await act(async () => root.render(<Harness />))
    expect(press(input(), "Enter").defaultPrevented).toBe(false)
    expect(press(input(), "ArrowRight").defaultPrevented).toBe(false)
  })

  test("the option can report a selection separate from the highlight and use its own ids", () => {
    function Custom() {
      const nav = useListNavigation({
        items,
        highlighted: "b",
        onHighlight: () => {},
        getId: (value) => `opt-${value}`,
      })
      return <span {...nav.getOptionProps("a", { selected: true })} />
    }
    act(() => root.render(<Custom />))
    const span = host.querySelector("span")!
    expect(span.id).toBe("opt-a")
    expect(span.getAttribute("aria-selected")).toBe("true")
    expect(span.hasAttribute("data-highlighted")).toBe(false)
  })

  test("a highlight outside the items gives no active descendant", async () => {
    function Missing() {
      const nav = useListNavigation({
        items,
        highlighted: "zzz",
        onHighlight: () => {},
      })
      return <input aria-activedescendant={nav.activeDescendant} />
    }
    await act(async () => root.render(<Missing />))
    expect(input().hasAttribute("aria-activedescendant")).toBe(false)
  })
})

describe("useTypeahead", () => {
  const labels = ["Alder", "Aspen", "Birch", "Bramble"]
  function Harness({ onMatch }: { onMatch: (index: number) => void }) {
    const typeahead = useTypeahead({ getLabel: (index) => labels[index], count: labels.length, onMatch })
    return <input onKeyDown={(event) => void typeahead.onKeyDown(event, 0)} />
  }

  test("collects letters inside the timeout and resets after it", async () => {
    vi.useFakeTimers()
    vi.setSystemTime(0)
    const matches: number[] = []
    function Tracked() {
      const [current, setCurrent] = React.useState(0)
      const typeahead = useTypeahead({
        getLabel: (index) => labels[index],
        count: labels.length,
        onMatch: (index) => {
          matches.push(index)
          setCurrent(index)
        },
      })
      return (
        <input
          onKeyDown={(event) => void typeahead.onKeyDown(event, current)}
        />
      )
    }
    await act(async () => root.render(<Tracked />))
    const field = host.querySelector("input")!
    press(field, "b")
    expect(matches).toEqual([2])
    vi.setSystemTime(200)
    press(field, "r")
    expect(matches).toEqual([2, 3])
    vi.setSystemTime(2000)
    press(field, "a")
    expect(matches).toEqual([2, 3, 0])
    vi.setSystemTime(2100)
    press(field, "a")
    expect(matches).toEqual([2, 3, 0, 1])
  })

  test("repeating one letter cycles", async () => {
    vi.useFakeTimers()
    vi.setSystemTime(0)
    const matches: number[] = []
    function Tracked() {
      const [current, setCurrent] = React.useState(0)
      const typeahead = useTypeahead({
        getLabel: (index) => labels[index],
        count: labels.length,
        onMatch: (index) => {
          matches.push(index)
          setCurrent(index)
        },
      })
      return (
        <input
          onKeyDown={(event) => void typeahead.onKeyDown(event, current)}
        />
      )
    }
    await act(async () => root.render(<Tracked />))
    const field = host.querySelector("input")!
    press(field, "a")
    vi.setSystemTime(100)
    press(field, "a")
    vi.setSystemTime(200)
    press(field, "a")
    expect(matches).toEqual([1, 0, 1])
  })

  test("ignores modifier chords, named keys, a leading space and misses", async () => {
    const onMatch = vi.fn()
    await act(async () => root.render(<Harness onMatch={onMatch} />))
    const field = host.querySelector("input")!
    expect(press(field, "a", { ctrlKey: true }).defaultPrevented).toBe(false)
    expect(press(field, "Enter").defaultPrevented).toBe(false)
    expect(press(field, " ").defaultPrevented).toBe(false)
    expect(press(field, "z").defaultPrevented).toBe(false)
    expect(onMatch).not.toHaveBeenCalled()
  })
})

describe("keyboard test helpers", () => {
  const labels = ["Alder", "Birch", "Aspen", "Cedar"]

  function Row() {
    const [current, setCurrent] = React.useState(0)
    const roving = useRovingFocus({ count: labels.length })
    const typeahead = useTypeahead({
      getLabel: (index) => labels[index],
      count: labels.length,
      onMatch: (index) => {
        setCurrent(index)
        roving.setActiveIndex(index)
        document.getElementById(`item-${index}`)?.focus()
      },
    })
    return (
      <div>
        {labels.map((label, index) => {
          const props = roving.getItemProps(index)
          return (
            <button
              key={label}
              id={`item-${index}`}
              type="button"
              {...props}
              onKeyDown={(event) => {
                if (!typeahead.onKeyDown(event, current)) props.onKeyDown(event)
              }}
            >
              {label}
            </button>
          )
        })}
      </div>
    )
  }

  function Layer() {
    const [open, setOpen] = React.useState(false)
    const trigger = React.useRef<HTMLButtonElement>(null)
    return (
      <div>
        <button ref={trigger} type="button" onClick={() => setOpen(true)}>
          Open
        </button>
        {open && (
          <div
            role="dialog"
            onKeyDown={(event) => {
              if (event.key !== "Escape") return
              setOpen(false)
              trigger.current?.focus()
            }}
          >
            <input aria-label="Inside" autoFocus />
          </div>
        )}
      </div>
    )
  }

  test("expectTypeahead drives a prefix match and a repeated letter", async () => {
    await act(async () => root.render(<Row />))
    await expectTypeahead(host, [...host.querySelectorAll("button")], labels)
  })

  test("expectEscapeRestoresFocus checks a layer that closes on Escape", async () => {
    await act(async () => root.render(<Layer />))
    const open = host.querySelector("button")!
    await expectEscapeRestoresFocus(open, () => open.click(), () => host.querySelector('[role="dialog"]'))
  })
})
