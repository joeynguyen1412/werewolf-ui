import { afterEach, describe, expect, test, vi } from "vitest"

import { OtpInput } from "@/registry/werewolf/angular/ui/otp-input"
import { change, show, type } from "./helpers/act"

function pasteText(input: HTMLInputElement, text: string) {
  const event = new Event("paste", { bubbles: true, cancelable: true }) as ClipboardEvent
  Object.defineProperty(event, "clipboardData", {
    value: { getData: (type: string) => (type === "text" || type === "text/plain" ? text : "") },
  })
  input.dispatchEvent(event)
  return event
}

describe("OtpInput interactions (Angular)", () => {
  let unmount = () => {}

  afterEach(() => {
    unmount()
    document.body.innerHTML = ""
  })

  const input = () => document.querySelector<HTMLInputElement>('input[data-slot="otp-input-input"]')!
  const slots = () => [...document.querySelectorAll<HTMLElement>('[data-slot="otp-input-slot"]')]
  const slotText = () => slots().map((s) => s.textContent)

  const open = (fields: Record<string, unknown> = {}) => {
    const completes: string[] = []
    const changes: string[] = []
    const shown = show(
      [OtpInput],
      '<ww-otp-input [length]="length" [variant]="variant" [pattern]="pattern" [readonly]="readonly" [(value)]="value" (valueChange)="onValue($event)" (complete)="onComplete($event)" />',
      {
        length: 6,
        variant: "joined" as const,
        pattern: "numeric" as const,
        readonly: false,
        value: "",
        onValue(v: string) { changes.push(v) },
        onComplete(v: string) { completes.push(v) },
        ...fields,
      },
    )
    unmount = shown.destroy
    return { ...shown, completes, changes }
  }

  test("[pin-input.paste] formatted and unformatted paste from start, middle, and selection preserves preceding slots and stops at capacity", () => {
    const first = open({ length: 6 })
    pasteText(input(), "12-34-56")
    first.draw()
    expect(slotText()).toEqual(["1", "2", "3", "4", "5", "6"])
    expect(first.state.value).toBe("123456")
    expect(first.completes).toEqual(["123456"])
    unmount()

    const cleanOverflow = open({ length: 6 })
    const cleanPaste = pasteText(input(), "987654321")
    expect(cleanPaste.defaultPrevented).toBe(false)
    type(input(), "987654321")
    cleanOverflow.draw()
    expect(input().value).toBe("987654")
    expect(slotText()).toEqual(["9", "8", "7", "6", "5", "4"])
    unmount()

    const middle = open({ length: 6, value: "1234" })
    input().focus()
    input().setSelectionRange(2, 2)
    pasteText(input(), "9-8-7-6")
    middle.draw()
    expect(input().value).toBe("129834")
    unmount()

    const alpha = open({ length: undefined, variant: "split", pattern: "alphanumeric", value: "ab" })
    input().focus()
    input().setSelectionRange(2, 2)
    pasteText(input(), "12-cd-34-ef-56")
    alpha.draw()
    expect(input().value).toBe("ab12cd34")
    unmount()

    const invalidSel = open({ length: 4, value: "1234" })
    input().focus()
    input().setSelectionRange(1, 3)
    pasteText(input(), "abc-!")
    invalidSel.draw()
    expect(input().value).toBe("1234")
  })

  test("[pin-input.paste] readOnly field ignores paste", () => {
    const shown = open({ length: 4, value: "12", readonly: true })
    pasteText(input(), "3456")
    shown.draw()
    expect(input().value).toBe("12")
    expect(shown.changes).toEqual([])
  })

  test("[pin-input.edit] repeated characters and overflow capping keep one character per slot", () => {
    const capped = open({ length: 4, value: "123456" })
    expect(input().value).toBe("1234")
    unmount()

    const shown = open({ length: 4 })
    for (const next of ["1", "11", "111", "1111", "11119"]) {
      type(input(), next)
      shown.draw()
    }
    expect(shown.changes).toEqual(["1", "11", "111", "1111"])
    expect(input().value).toBe("1111")
  })

  test("[pin-input.filter] invalid characters in numeric and alphanumeric modes neither advance nor complete", () => {
    const shown = open({ length: 4, value: "123" })
    input().dispatchEvent(new FocusEvent("focus"))
    shown.draw()
    type(input(), "123x")
    shown.draw()
    type(input(), "123-")
    shown.draw()
    expect(shown.changes).toEqual([])
    expect(shown.completes).toEqual([])
    expect(input().value).toBe("123")
    expect(slots()[3].hasAttribute("data-active")).toBe(true)
    unmount()

    const alpha = open({ length: 4, pattern: "alphanumeric", value: "a1B" })
    type(input(), "a1B-")
    alpha.draw()
    expect(alpha.completes).toEqual([])
    type(input(), "a1B2")
    alpha.draw()
    expect(alpha.completes).toEqual(["a1B2"])
  })

  test("[pin-input.remove] backspace and middle deletion compact without holes or underflow", () => {
    const shown = open({ length: 4, value: "1234" })
    type(input(), "134")
    shown.draw()
    expect(slotText()).toEqual(["1", "3", "4", ""])
    type(input(), "")
    shown.draw()
    type(input(), "")
    shown.draw()
    expect(slotText()).toEqual(["", "", "", ""])
  })

  test("[pin-input.sync] parent updates and reset keep slots and input aligned", () => {
    const shown = open({ length: 4, value: "12" })
    expect(slotText()).toEqual(["1", "2", "", ""])
    change(shown.fixture, { value: "" })
    expect(input().value).toBe("")
    type(input(), "9")
    shown.draw()
    expect(input().value).toBe("9")
    expect(slotText()).toEqual(["9", "", "", ""])
  })

  test("[pin-input.edit] [pin-input.paste] onComplete is idempotent across mount, rerenders, overflow, and invalid input", () => {
    const shown = open({ length: 4, value: "123" })
    input().setSelectionRange(0, 3)
    pasteText(input(), "12-34-56")
    shown.draw()
    expect(shown.completes).toEqual(["1234"])

    type(input(), "1234x")
    shown.draw()
    type(input(), "12345")
    shown.draw()
    pasteText(input(), "99-99")
    shown.draw()
    expect(shown.completes).toEqual(["1234"])

    type(input(), "123")
    shown.draw()
    type(input(), "1234")
    shown.draw()
    expect(shown.completes).toEqual(["1234", "1234"])
    unmount()

    const onMountComplete = vi.fn()
    const prefilled = open({ length: 4, value: "7777", onComplete: onMountComplete })
    prefilled.draw()
    expect(onMountComplete).not.toHaveBeenCalled()
  })
})
