// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { Tokenizer } from "@/registry/werewolf/ui/tokenizer"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe("Tokenizer interactions (React)", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  const mount = (node: React.ReactNode) => act(() => root.render(node))
  const input = () => container.querySelector<HTMLInputElement>('[data-slot="tokenizer-input"]')!
  const tokenTexts = () =>
    [...container.querySelectorAll<HTMLElement>('[data-slot="token"]')].map((el) => el.textContent?.trim())
  const removeBtn = (val: string) => container.querySelector<HTMLButtonElement>(`[aria-label="Remove ${val}"]`)!
  const typeText = (val: string) =>
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
      setter.call(input(), val)
      input().dispatchEvent(new Event("input", { bubbles: true }))
    })
  const press = (target: Element, key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })
    act(() => {
      target.dispatchEvent(event)
    })
    return event
  }

  test("[tags-input.add] typing and confirming with Enter or comma trims, adds once, empties draft, and keeps focus", () => {
    const changes: string[][] = []
    mount(<Tokenizer aria-label="Tags" onValueChange={(v) => changes.push(v)} />)
    act(() => input().focus())
    typeText("  design  ")
    press(input(), "Enter")
    expect(tokenTexts()).toEqual(["design"])
    expect(input().value).toBe("")
    expect(document.activeElement).toBe(input())

    typeText(" tokens ")
    press(input(), ",")
    expect(tokenTexts()).toEqual(["design", "tokens"])
    expect(input().value).toBe("")
    expect(changes).toEqual([["design"], ["design", "tokens"]])

    // Blank draft or comma on empty input adds nothing.
    typeText("   ")
    press(input(), "Enter")
    expect(tokenTexts()).toEqual(["design", "tokens"])
  })

  test("[tags-input.escape] Escape, blur, click editor, and Delete never remove a stale tag", () => {
    const changes: string[][] = []
    mount(
      <div>
        <Tokenizer aria-label="Tags" defaultValue={["alpha", "beta"]} onValueChange={(v) => changes.push(v)} />
        <button type="button" id="outside">Outside</button>
      </div>,
    )
    act(() => input().focus())
    typeText("draft")
    const esc = press(input(), "Escape")
    expect(esc.defaultPrevented).toBe(false)
    act(() => input().blur())
    act(() => input().focus())
    press(input(), "Delete")
    expect(tokenTexts()).toEqual(["alpha", "beta"])
    expect(changes).toEqual([])

    // Escape from a token remove button does not remove any tag either.
    act(() => removeBtn("beta").focus())
    press(removeBtn("beta"), "Escape")
    press(input(), "Delete")
    expect(tokenTexts()).toEqual(["alpha", "beta"])
  })

  test("[tags-input.leave] blur leaves uncommitted draft intact and remove button does not commit draft", () => {
    const changes: string[][] = []
    mount(
      <form>
        <Tokenizer aria-label="Tags" name="tags" defaultValue={["alpha", "beta"]} onValueChange={(v) => changes.push(v)} />
        <button type="button" id="outside">Outside</button>
      </form>,
    )
    act(() => input().focus())
    typeText("pending")
    act(() => document.querySelector<HTMLButtonElement>("#outside")!.focus())
    expect(tokenTexts()).toEqual(["alpha", "beta"])
    expect(input().value).toBe("pending")
    expect(new FormData(container.querySelector("form")!).getAll("tags")).toEqual(["alpha", "beta"])

    // Clicking a remove button removes only that tag, preserves draft, and returns focus to input.
    act(() => removeBtn("alpha").click())
    expect(tokenTexts()).toEqual(["beta"])
    expect(input().value).toBe("pending")
    expect(document.activeElement).toBe(input())
    expect(changes).toEqual([["beta"]])
  })

  test("[tags-input.duplicates] rejects duplicate entries across Enter, comma, whitespace, and pasted text without duplicate key errors", () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      const changes: string[][] = []
      mount(<Tokenizer aria-label="Tags" defaultValue={["design"]} onValueChange={(v) => changes.push(v)} />)

      typeText("design")
      press(input(), "Enter")
      typeText(" design ")
      press(input(), ",")
      expect(tokenTexts()).toEqual(["design"])
      expect(changes).toEqual([])
      expect(input().value).toBe(" design ")

      // Controlled duplicate values passed by parent must not emit duplicate key warnings.
      mount(<Tokenizer aria-label="Tags" name="tags" value={["a", "a"]} />)
      expect(tokenTexts()).toEqual(["a", "a"])
      const keyWarnings = errSpy.mock.calls.filter((args) => String(args[0]).includes("same key"))
      expect(keyWarnings).toEqual([])
    } finally {
      errSpy.mockRestore()
    }
  })

  test("[tags-input.paste] pasting text inserts plain draft until Enter or comma commit", () => {
    mount(<Tokenizer aria-label="Tags" />)
    act(() => input().focus())
    const paste = new Event("paste", { bubbles: true, cancelable: true })
    act(() => {
      input().dispatchEvent(paste)
    })
    typeText("one, two")
    expect(paste.defaultPrevented).toBe(false)
    expect(tokenTexts()).toEqual([])
    expect(input().value).toBe("one, two")
    press(input(), "Enter")
    expect(tokenTexts()).toEqual(["one, two"])
  })

  test("[tags-input.submit] form submit tracks added, removed, cleared, and disabled tokens in order", () => {
    let setTags!: (next: string[]) => void
    let setDisabled!: (next: boolean) => void
    function FormHost() {
      const [tags, _setTags] = React.useState(["one", "two"])
      const [disabled, _setDisabled] = React.useState(false)
      setTags = _setTags
      setDisabled = _setDisabled
      return (
        <form>
          <Tokenizer aria-label="Tags" name="tags" value={tags} onValueChange={_setTags} disabled={disabled} />
        </form>
      )
    }
    mount(<FormHost />)
    const form = () => container.querySelector("form")!

    // Enter with draft commits token and prevents form submit.
    typeText("three")
    const draftEnter = press(input(), "Enter")
    expect(draftEnter.defaultPrevented).toBe(true)
    expect(new FormData(form()).getAll("tags")).toEqual(["one", "two", "three"])

    // Enter with duplicate draft still prevents form submit.
    typeText("two")
    const dupEnter = press(input(), "Enter")
    expect(dupEnter.defaultPrevented).toBe(true)
    typeText("")

    // Enter on empty draft allows form submit.
    const emptyEnter = press(input(), "Enter")
    expect(emptyEnter.defaultPrevented).toBe(false)

    // Remove middle token updates FormData order.
    act(() => removeBtn("two").click())
    expect(new FormData(form()).getAll("tags")).toEqual(["one", "three"])

    // Disabling disables hidden inputs so FormData omits them.
    act(() => setDisabled(true))
    expect(new FormData(form()).getAll("tags")).toEqual([])

    // Re-enabling and clearing to empty leaves zero values.
    act(() => {
      setDisabled(false)
      setTags([])
    })
    expect(new FormData(form()).getAll("tags")).toEqual([])
  })

  test("[tags-input.remove] [tags-input.flags] [tags-input.clear] Backspace, focus-then-disable, and controlled clear", () => {
    const changes: string[][] = []
    let setVal!: (next: string[]) => void
    function Host() {
      const [val, _setVal] = React.useState(["a", "b"])
      const [disabled, setDisabled] = React.useState(false)
      setVal = _setVal
      return (
        <div>
          <Tokenizer
            aria-label="Tags"
            value={val}
            disabled={disabled}
            onValueChange={(next) => {
              changes.push(next)
              _setVal(next)
            }}
          />
          <button type="button" id="disable" onClick={() => setDisabled(true)}>Disable</button>
        </div>
      )
    }
    mount(<Host />)
    act(() => input().focus())
    typeText("draft")
    press(input(), "Backspace")
    expect(tokenTexts()).toEqual(["a", "b"])

    typeText("")
    press(input(), "Backspace")
    expect(tokenTexts()).toEqual(["a"])

    act(() => setVal([]))
    expect(tokenTexts()).toEqual([])

    act(() => input().focus())
    act(() => container.querySelector<HTMLButtonElement>("#disable")!.click())
    expect(input().disabled).toBe(true)
    expect(container.querySelectorAll('[data-slot="token-remove"]')).toHaveLength(0)
  })
})
