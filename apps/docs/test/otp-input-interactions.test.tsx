// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { OtpInput } from "@/registry/werewolf/ui/otp-input"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function typeText(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
  act(() => {
    setter.call(input, value)
    input.dispatchEvent(new Event("input", { bubbles: true }))
  })
}

function pasteText(input: HTMLInputElement, text: string) {
  const event = new Event("paste", { bubbles: true, cancelable: true }) as ClipboardEvent
  Object.defineProperty(event, "clipboardData", {
    value: { getData: (type: string) => (type === "text" || type === "text/plain" ? text : "") },
  })
  act(() => {
    input.dispatchEvent(event)
  })
  return event
}

describe("OtpInput interactions (React)", () => {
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
  const input = () => container.querySelector<HTMLInputElement>('input[data-slot="otp-input-input"]')!
  const slots = () => [...container.querySelectorAll<HTMLElement>('[data-slot="otp-input-slot"]')]
  const slotText = () => slots().map((s) => s.textContent)

  test("[pin-input.paste] formatted and unformatted paste from start, middle, and selection preserves preceding slots and stops at capacity", () => {
    const changes: string[] = []
    const completes: string[] = []
    mount(<OtpInput length={6} onValueChange={(v) => changes.push(v)} onComplete={(v) => completes.push(v)} />)

    // Paste formatted code with separators from start.
    pasteText(input(), "12-34-56")
    expect(slotText()).toEqual(["1", "2", "3", "4", "5", "6"])
    expect(changes).toEqual(["123456"])
    expect(completes).toEqual(["123456"])

    // Clean-digit paste delegates to browser native paste so maxlength handles it.
    mount(<OtpInput key="clean-overflow" length={6} onValueChange={(v) => changes.push(v)} />)
    const cleanPaste = pasteText(input(), "987654321")
    expect(cleanPaste.defaultPrevented).toBe(false)
    typeText(input(), "987654321")
    expect(input().value).toBe("987654")
    expect(slotText()).toEqual(["9", "8", "7", "6", "5", "4"])

    // Paste from middle caret preserves before/after slots and stops at capacity.
    mount(<OtpInput key="middle" length={6} defaultValue="1234" />)
    act(() => input().focus())
    input().setSelectionRange(2, 2)
    pasteText(input(), "9-8-7-6")
    expect(input().value).toBe("129834")
    expect(slotText()).toEqual(["1", "2", "9", "8", "3", "4"])

    // Alphanumeric split field accepts letters and drops separators past length 8.
    mount(<OtpInput key="alpha" variant="split" pattern="alphanumeric" defaultValue="ab" />)
    act(() => input().focus())
    input().setSelectionRange(2, 2)
    pasteText(input(), "12-cd-34-ef-56")
    expect(input().value).toBe("ab12cd34")
    expect(slotText()).toEqual(["a", "b", "1", "2", "c", "d", "3", "4"])

    // All-invalid paste does not delete a selected character.
    mount(<OtpInput key="invalid-sel" length={4} defaultValue="1234" />)
    act(() => input().focus())
    input().setSelectionRange(1, 3)
    pasteText(input(), "abc-!")
    expect(input().value).toBe("1234")
  })

  test("[pin-input.paste] readOnly field ignores paste", () => {
    const changes: string[] = []
    mount(<OtpInput length={4} defaultValue="12" readOnly onValueChange={(v) => changes.push(v)} />)
    pasteText(input(), "3456")
    expect(input().value).toBe("12")
    expect(changes).toEqual([])
  })

  test("[pin-input.edit] repeated characters and overflow capping keep one character per slot", () => {
    const changes: string[] = []
    mount(<OtpInput length={4} defaultValue="123456" onValueChange={(v) => changes.push(v)} />)
    expect(input().value).toBe("1234")
    expect(slotText()).toEqual(["1", "2", "3", "4"])

    mount(<OtpInput key="type" length={4} onValueChange={(v) => changes.push(v)} />)
    typeText(input(), "1")
    typeText(input(), "11")
    typeText(input(), "111")
    typeText(input(), "1111")
    typeText(input(), "11119")
    expect(changes).toEqual(["1", "11", "111", "1111"])
    expect(input().value).toBe("1111")
  })

  test("[pin-input.filter] invalid characters in numeric and alphanumeric modes neither advance nor complete", () => {
    const changes: string[] = []
    const completes: string[] = []
    mount(<OtpInput length={4} defaultValue="123" onValueChange={(v) => changes.push(v)} onComplete={(v) => completes.push(v)} />)
    act(() => input().focus())
    typeText(input(), "123x")
    typeText(input(), "123-")
    typeText(input(), "123 ")
    expect(changes).toEqual([])
    expect(completes).toEqual([])
    expect(input().value).toBe("123")
    expect(slots()[3].hasAttribute("data-active")).toBe(true)

    mount(<OtpInput key="alpha" length={4} pattern="alphanumeric" defaultValue="a1B" onValueChange={(v) => changes.push(v)} onComplete={(v) => completes.push(v)} />)
    typeText(input(), "a1B-")
    expect(changes).toEqual([])
    expect(completes).toEqual([])
    typeText(input(), "a1B2")
    expect(changes).toEqual(["a1B2"])
    expect(completes).toEqual(["a1B2"])
  })

  test("[pin-input.remove] backspace and middle deletion compact without holes or underflow", () => {
    mount(<OtpInput length={4} defaultValue="1234" />)
    typeText(input(), "134")
    expect(slotText()).toEqual(["1", "3", "4", ""])
    typeText(input(), "13")
    typeText(input(), "1")
    typeText(input(), "")
    typeText(input(), "")
    expect(slotText()).toEqual(["", "", "", ""])
    expect(input().value).toBe("")
  })

  test("[pin-input.sync] controlled updates, reset, and rejection keep DOM value and slots aligned", () => {
    const onValueChange = vi.fn()
    const onComplete = vi.fn()
    let setVal!: (v: string) => void
    let reject = true
    function Controlled() {
      const [val, _setVal] = React.useState("12")
      setVal = _setVal
      return (
        <OtpInput
          length={4}
          value={val}
          onValueChange={(next) => {
            onValueChange(next)
            if (!reject) _setVal(next)
          }}
          onComplete={onComplete}
        />
      )
    }
    mount(<Controlled />)
    // Parent holds "12" when user types "3": DOM input.value must stay "12", not leak "123".
    typeText(input(), "123")
    expect(onValueChange).toHaveBeenCalledWith("123")
    expect(input().value).toBe("12")
    expect(slotText()).toEqual(["1", "2", "", ""])
    expect(onComplete).not.toHaveBeenCalled()

    reject = false
    act(() => setVal(""))
    expect(input().value).toBe("")
    typeText(input(), "9")
    expect(input().value).toBe("9")
    expect(slotText()).toEqual(["9", "", "", ""])
  })

  test("[pin-input.edit] [pin-input.paste] onComplete is idempotent across mount, rerenders, overflow, and invalid input", () => {
    const completes: string[] = []
    function App({ tick, cb }: { tick: number; cb: (v: string) => void }) {
      return <OtpInput length={4} defaultValue="123" data-tick={tick} onComplete={cb} />
    }
    mount(<App tick={0} cb={(v) => completes.push(v)} />)
    input().setSelectionRange(0, 3)
    pasteText(input(), "12-34-56")
    expect(completes).toEqual(["1234"])

    // Re-rendering with a new callback reference and typing invalid/extra characters must not refire.
    mount(<App tick={1} cb={(v) => completes.push(`again:${v}`)} />)
    typeText(input(), "1234x")
    typeText(input(), "12345")
    pasteText(input(), "99-99")
    expect(completes).toEqual(["1234"])

    // Clearing back to partial and refilling fires once again.
    typeText(input(), "123")
    typeText(input(), "1234")
    expect(completes).toEqual(["1234", "again:1234"])

    // Full initial defaultValue does not fire on mount.
    const onMountComplete = vi.fn()
    mount(<OtpInput key="prefilled" length={4} defaultValue="7777" onComplete={onMountComplete} />)
    expect(onMountComplete).not.toHaveBeenCalled()
  })
})
