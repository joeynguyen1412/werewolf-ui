import { Component, ElementRef, inject, signal } from "@angular/core"
import { FormField, email, form, required } from "@angular/forms/signals"
import { TestBed } from "@angular/core/testing"
import { describe, expect, test } from "vitest"

import { Checkbox } from "@/registry/werewolf/angular/ui/checkbox"
import { Counter } from "@/registry/werewolf/angular/ui/counter"
import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "@/registry/werewolf/angular/ui/field"
import { Input } from "@/registry/werewolf/angular/ui/input"
import { Label } from "@/registry/werewolf/angular/ui/label"
import { OtpInput } from "@/registry/werewolf/angular/ui/otp-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/werewolf/angular/ui/select"
import { Switch } from "@/registry/werewolf/angular/ui/switch"
import { Textarea } from "@/registry/werewolf/angular/ui/textarea"
import { Tokenizer } from "@/registry/werewolf/angular/ui/tokenizer"
import { Portal } from "@/registry/werewolf/angular/lib/overlay"
import { $, change, key, show, type } from "./helpers/act"

const field = [Field, FieldControl, FieldDescription, FieldError, FieldLabel, Label]
const slot = (name: string) => `[data-slot="${name}"]`

class Message {
  readonly text = signal("Enter an email.")
}
Component({ selector: "app-message", template: "{{ text() }}" })(Message)

describe("Field", () => {
  test("a message without text is not there at any moment, and one that a component writes counts", () => {
    const seen: (string | null)[] = []
    class Empty {
      private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
      ngAfterViewChecked() {
        seen.push($(this.host, "input").getAttribute("aria-invalid"))
      }
    }
    Component({ template: `<div wwField><ww-input wwFieldControl /><ww-field-error>{{ "" }}</ww-field-error></div>`, imports: [...field, Input] })(Empty)
    const fixture = TestBed.createComponent(Empty)
    fixture.detectChanges()
    expect(new Set(seen)).toEqual(new Set([null]))
    expect(fixture.nativeElement.querySelector(slot("field-error"))).toBeNull()

    const { host, draw } = show([...field, Input, Message], `<div wwField><ww-input wwFieldControl /><ww-field-error><app-message /></ww-field-error></div>`)
    draw()
    expect($(host, slot("field-error")).textContent).toBe("Enter an email.")
    expect($(host, "input").getAttribute("aria-invalid")).toBe("true")
  })

  test.each([
    ["a native input", [], '<input wwFieldControl type="email" />', "input"],
    ["Input", [Input], '<ww-input wwFieldControl type="email" />', "input"],
    ["Textarea", [Textarea], "<ww-textarea wwFieldControl />", "textarea"],
    ["Checkbox", [Checkbox], "<ww-checkbox wwFieldControl />", '[role="checkbox"]'],
    ["Switch", [Switch], "<ww-switch wwFieldControl />", '[role="switch"]'],
    ["Counter", [Counter], "<ww-counter wwFieldControl />", "input"],
    ["Tokenizer", [Tokenizer], "<ww-tokenizer wwFieldControl />", "input"],
    ["OtpInput", [OtpInput], "<ww-otp-input wwFieldControl />", "input"],
    ["Select", [Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Portal], '<ww-select><button wwSelectTrigger wwFieldControl><ww-select-value placeholder="Pick" /></button><ww-select-content *wwPortal><ww-select-item value="a">A</ww-select-item></ww-select-content></ww-select>', '[role="combobox"]'],
  ] as const)("names, describes and marks %s", async (_, imports, control, selector) => {
    const { host, fixture } = show(
      [...field, ...imports],
      `<div wwField [required]="required" [disabled]="disabled"><ww-label wwFieldLabel>Email</ww-label>${control}<ww-field-description>Work address.</ww-field-description><ww-field-error>{{ error }}</ww-field-error></div>`,
      { error: "", required: false, disabled: false },
    )
    const settle = async () => (await fixture.whenStable(), fixture.detectChanges())
    await settle()
    const input = () => $(host, selector)
    const id = (name: string) => $(host, slot(name))?.id
    expect(input().id).toBeTruthy()
    expect($(host, "label").getAttribute("for")).toBe(input().id)
    expect(input().getAttribute("aria-describedby")).toBe(id("field-description"))
    expect(input().getAttribute("aria-invalid")).toBeNull()
    expect($(host, slot("field-error"))).toBeNull()

    change(fixture, { error: "Enter an email address." })
    await settle()
    expect(input().getAttribute("aria-describedby")).toBe(`${id("field-description")} ${id("field-error")}`)
    expect(input().getAttribute("aria-invalid")).toBe("true")

    change(fixture, { error: "", required: true, disabled: true })
    await settle()
    expect(input().getAttribute("aria-describedby")).toBe(id("field-description"))
    expect(input().getAttribute("aria-invalid")).toBeNull()
    expect(input().hasAttribute("required") || input().getAttribute("aria-required") === "true").toBe(true)
    expect((input() as HTMLInputElement).disabled).toBe(true)
  })
})

describe("a signal form", () => {
  test("drives the controls through [formField], inside a Field and out of one", async () => {
    class Host {
      readonly model = signal({ email: "", agree: false, seats: 2, tags: ["a"], code: "" })
      readonly form = form(this.model, (path) => {
        required(path.email)
        email(path.email, { message: "Enter an email address." })
        required(path.agree)
      })
    }
    const type_ = Component({
      selector: "signal-form-host",
      imports: [...field, FormField, Input, Checkbox, Counter, Tokenizer, OtpInput],
      template: `
        <div wwField><ww-label wwFieldLabel>Email</ww-label><ww-input wwFieldControl [formField]="form.email" />
          <ww-field-error>{{ form.email().touched() ? form.email().errors()[0]?.message : "" }}</ww-field-error></div>
        <ww-checkbox [formField]="form.agree" aria-label="Agree" /><ww-counter [formField]="form.seats" aria-label="Seats" />
        <ww-tokenizer [formField]="form.tags" aria-label="Tags" /><ww-otp-input [formField]="form.code" aria-label="Code" />`,
    })(Host)
    const fixture = TestBed.createComponent(type_)
    const host = fixture.nativeElement as HTMLElement
    document.body.append(host)
    const settle = async () => (fixture.detectChanges(), await fixture.whenStable(), fixture.detectChanges())
    await settle()
    const box = $<HTMLInputElement>(host, `${slot("field")} input`)
    expect($(host, "label").getAttribute("for")).toBe(box.id)
    expect(box.required).toBe(true)
    // An error waits until the person leaves the field.
    expect(box.getAttribute("aria-invalid")).toBeNull()
    type(box, "linh")
    box.dispatchEvent(new FocusEvent("blur"))
    await settle()
    expect(box.getAttribute("aria-invalid")).toBe("true")
    expect($(host, slot("field-error")).textContent).toContain("Enter an email address.")
    type(box, "linh@example.com")
    $(host, '[role="checkbox"]').click()
    $(host, slot("increment")).click()
    const tags = $<HTMLInputElement>(host, slot("tokenizer-input"))
    type(tags, "b")
    key(tags, "Enter")
    type($<HTMLInputElement>(host, `${slot("otp-input")} input`), "12")
    await settle()
    expect(box.getAttribute("aria-invalid")).toBeNull()
    expect(fixture.componentInstance.model()).toEqual({ email: "linh@example.com", agree: true, seats: 3, tags: ["a", "b"], code: "12" })
    fixture.componentInstance.model.set({ email: "an@example.com", agree: false, seats: 5, tags: [], code: "3" })
    await settle()
    expect([box.value, $(host, '[role="checkbox"]').getAttribute("aria-checked"), $<HTMLInputElement>(host, slot("counter-value")).value, host.querySelectorAll(slot("token")).length]).toEqual(["an@example.com", "false", "5", 0])
    fixture.destroy()
  })
})

describe("Tokenizer", () => {
  test("Enter and a comma add, duplicates are skipped, Backspace and the remove button remove", () => {
    const { host, state, draw } = show([Tokenizer], '<ww-tokenizer [(value)]="tags" aria-label="Tags" />', { tags: ["a"] })
    const input = $<HTMLInputElement>(host, slot("tokenizer-input"))
    const press = (name: string, text?: string) => {
      if (text !== undefined) type(input, text)
      key(input, name)
      draw()
      return state.tags
    }
    expect(input.getAttribute("aria-label")).toBe("Tags")
    expect(press("Enter", "b")).toEqual(["a", "b"])
    expect(input.value).toBe("")
    expect(press(",", "a")).toEqual(["a", "b"])
    expect(press("Backspace", "")).toEqual(["a"])
    $(host, slot("token-remove")).click()
    draw()
    expect(state.tags).toEqual([])
    expect($(host, slot("token"))).toBeNull()
  })
})

describe("Counter", () => {
  test("the buttons, the arrow keys, Home, End and typing change the value", () => {
    const { host, state, draw } = show([Counter], '<ww-counter [(value)]="count" [max]="5" aria-label="Seats" />', { count: 2 })
    const input = $<HTMLInputElement>(host, slot("counter-value"))
    const press = (name: string) => (key(input, name), draw(), state.count)
    const leave = (text: string) => (type(input, text), input.dispatchEvent(new FocusEvent("blur")), draw(), state.count)
    $(host, slot("increment")).click()
    draw()
    expect(state.count).toBe(3)
    expect(press("ArrowDown")).toBe(2)
    expect(press("End")).toBe(5)
    expect($<HTMLButtonElement>(host, slot("increment")).disabled).toBe(true)
    expect(press("Home")).toBe(0)
    expect(leave("9")).toBe(5)
    expect(leave("abc")).toBe(5)
    expect(input.value).toBe("5")
  })
})

describe("OtpInput", () => {
  test("takes the field's attributes, filters typing and says once that the code is complete", () => {
    const done: string[] = []
    const { host, state, draw } = show([OtpInput], '<ww-otp-input name="code" aria-label="Code" [length]="4" [(value)]="code" (complete)="done.push($event)" />', { code: "", done })
    const input = $<HTMLInputElement>(host, "input")
    expect([input.getAttribute("aria-label"), input.autocomplete, input.name]).toEqual(["Code", "one-time-code", "code"])
    input.dispatchEvent(new FocusEvent("focus"))
    draw()
    expect($(host, slot("otp-input-slot")).dataset["active"]).toBe("true")
    type(input, "1a2")
    draw()
    expect(state.code).toBe("12")
    type(input, "12345")
    draw()
    expect(state.code).toBe("1234")
    expect(done).toEqual(["1234"])
    expect(input.value).toBe("1234")
  })
})

test("a form reset takes Counter, Tokenizer and OtpInput back to what they started with", async () => {
  const { host, state, fixture } = show([Counter, Tokenizer, OtpInput], '<form><ww-counter name="seats" [(value)]="seats" aria-label="Seats" /><ww-tokenizer name="tags" [(value)]="tags" aria-label="Tags" /><ww-otp-input name="code" [(value)]="code" aria-label="Code" /></form>', { seats: 2, tags: ["a"], code: "12" })
  await fixture.whenStable()
  const submitted = () => [...new FormData($<HTMLFormElement>(host, "form"))].map(([name, value]) => `${name}=${value}`)
  const first = submitted()
  change(fixture, { seats: 4, tags: ["a", "b"], code: "34" })
  expect(submitted()).not.toEqual(first)
  $<HTMLFormElement>(host, "form").reset()
  fixture.detectChanges()
  expect([state.seats, state.tags, state.code]).toEqual([2, ["a"], "12"])
  expect(submitted()).toEqual(first)
})
