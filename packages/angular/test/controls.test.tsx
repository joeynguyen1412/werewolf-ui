import { describe, expect, test } from "vitest"

import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import * as R from "@/registry/werewolf/ui/input"
import { Label } from "@/registry/werewolf/ui/label"
import { Switch } from "@/registry/werewolf/ui/switch"
import { Textarea } from "@/registry/werewolf/ui/textarea"
import { Toggle } from "@/registry/werewolf/ui/toggle"
import { Checkbox as NgCheckbox } from "@/registry/werewolf/angular/ui/checkbox"
import { Input as NgInput } from "@/registry/werewolf/angular/ui/input"
import { Switch as NgSwitch } from "@/registry/werewolf/angular/ui/switch"
import { Textarea as NgTextarea } from "@/registry/werewolf/angular/ui/textarea"
import { Toggle as NgToggle } from "@/registry/werewolf/angular/ui/toggle"
import { $, show, type } from "./helpers/act"
import { sameAsReact } from "./helpers/from-react"

const icon = <svg data-icon="search" />
const hint = { tooltip: "Used to sign in", tooltipLabel: "About email" }

describe("Label", () => {
  test.each([{}, { required: true }, { optional: true, optionalText: "Tùy chọn" }, { disabled: true, htmlFor: "email" }, hint, { ...hint, "data-slot": "field-label", className: "w-full" }])("%o", async (props) => {
    // React's tooltip also writes its own open state on the trigger, which no style reads.
    await sameAsReact(<Label {...props}>Email</Label>, { ignore: /^data-state$/ })
  })
})

describe("Switch", () => {
  for (const size of ["md", "lg", "xl"] as const)
    for (const checked of [false, true])
      test(`${size} ${checked ? "on" : "off"}`, async () => {
        await sameAsReact(<Switch size={size} checked={checked} aria-label="Wi-Fi" />)
      })
  test("disabled with a label and a description", async () => {
    await sameAsReact(<Switch label="Wi-Fi" description="Joins known networks" disabled required defaultChecked className="mt-md" />)
  })
  test("[(checked)] follows a press", () => {
    const { host, state, draw } = show([NgSwitch], '<ww-switch [(checked)]="on" aria-label="Wi-Fi" />', { on: false })
    $(host, '[data-slot="switch"]').click()
    draw()
    expect(state.on).toBe(true)
    expect($(host, '[data-slot="switch"]').getAttribute("aria-checked")).toBe("true")
  })
})

describe("Checkbox", () => {
  for (const checked of [false, true, "indeterminate"] as const)
    test(String(checked), async () => {
      await sameAsReact(<Checkbox checked={checked} aria-label="Done" />)
    })
  test("invalid, labelled, described, and disabled while checked", async () => {
    await sameAsReact(<Checkbox invalid label="Terms" description="Read them first" required />)
    await sameAsReact(<Checkbox disabled defaultChecked aria-label="Done" />)
  })
  test("a press turns partly on to on, then off", () => {
    const { host, state, draw } = show([NgCheckbox], '<ww-checkbox [(checked)]="on" [(indeterminate)]="some" aria-label="Done" />', { on: false, some: true })
    const box = $(host, '[data-slot="checkbox"]')
    box.click()
    draw()
    expect(state).toMatchObject({ on: true, some: false })
    box.click()
    draw()
    expect(state).toMatchObject({ on: false, some: false })
    expect(box.getAttribute("aria-checked")).toBe("false")
  })
})

describe("Toggle", () => {
  for (const variant of ["default", "outline"] as const)
    for (const size of ["sm", "md", "lg", "xl"] as const)
      for (const pressed of [false, true])
        test(`${variant} ${size} ${pressed}`, async () => {
          await sameAsReact(<Toggle variant={variant} size={size} pressed={pressed}>Bold</Toggle>)
        })
  test("icon only, disabled", async () => {
    await sameAsReact(<Toggle iconOnly aria-label="Bold" disabled>B</Toggle>)
  })
  test("[(pressed)] follows a press", () => {
    const { host, state, draw } = show([NgToggle], '<button wwToggle [(pressed)]="on" aria-label="Bold">B</button>', { on: false })
    $(host, "button").click()
    draw()
    expect(state.on).toBe(true)
    expect($(host, "button").getAttribute("aria-pressed")).toBe("true")
  })
})

describe("Input", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`bare ${size}`, async () => {
      await sameAsReact(<R.Input size={size} placeholder="Email" />)
    })
  test.each([
    { type: "number" },
    { invalid: true, "aria-describedby": "err" },
    { disabled: true, defaultValue: "x" },
    { className: "w-64" },
    { loading: true },
    { clearable: true, defaultValue: "abc", clearLabel: "Clear search", type: "search" },
    { type: "password", showPasswordToggle: true },
    { leadingText: "https://", trailingText: ".com", size: "xl" },
    { leadingText: "USD", disabled: true },
  ] as const)("%o", async (props) => {
    await sameAsReact(<R.Input {...(props as object)} />)
  })
  test("icons on both sides", async () => {
    await sameAsReact(<R.Input leadingIcon={icon} trailingIcon={icon} />)
  })
  test("inside an InputGroup with an addon and a button", async () => {
    await sameAsReact(
      <R.InputGroup size="lg" className="w-80">
        <R.Input className="font-mono" />
        <R.InputGroupAddon>K</R.InputGroupAddon>
        <R.InputGroupButton iconOnly aria-label="Copy">C</R.InputGroupButton>
      </R.InputGroup>,
    )
  })
  test("[(value)], clear, and a value set from outside", () => {
    const { host, state, draw, fixture } = show([NgInput], '<ww-input [(value)]="text" clearable (clear)="cleared = cleared + 1" />', { text: "abc", cleared: 0 })
    const input = $<HTMLInputElement>(host, "input")
    expect(input.value).toBe("abc")
    $(host, '[data-slot="input-clear"]').click()
    draw()
    expect(state).toMatchObject({ text: "", cleared: 1 })
    expect(input.value).toBe("")
    expect(document.activeElement).toBe(input)
    type(input, "typed")
    draw()
    expect(state.text).toBe("typed")
    state.text = ""
    fixture.changeDetectorRef.markForCheck()
    draw()
    expect(input.value).toBe("")
  })
  test("the password toggle shows the text", () => {
    const { host, draw } = show([NgInput], '<ww-input type="password" showPasswordToggle />')
    $(host, '[data-slot="input-password-toggle"]').click()
    draw()
    expect($(host, "input").getAttribute("type")).toBe("text")
    expect($(host, '[data-slot="input-password-toggle"]').getAttribute("aria-pressed")).toBe("true")
  })
  test("what an app writes on the tag goes to the field, once", () => {
    const { host } = show([NgInput], '<ww-input id="email" data-testid="email" spellcheck="false" title="Email" data-slot="mine" />')
    expect(host.querySelectorAll("#email, [data-testid], [title]")).toHaveLength(1)
    expect($(host, "input").outerHTML).toMatch(/spellcheck="false"/)
    expect($(host, "input").dataset.slot).toBe("mine")
  })
})

describe("Textarea", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    for (const resize of ["none", "vertical", "both"] as const)
      test(`${size} ${resize}`, async () => {
        await sameAsReact(<Textarea size={size} resize={resize} />)
      })
  test.each([
    { invalid: true, disabled: true },
    { showCount: true, defaultValue: "Hello", className: "w-80" },
    { showCount: true, maxLength: 160, defaultValue: "Hi", "aria-describedby": "hint" },
  ])("%o", async (props) => {
    await sameAsReact(<Textarea {...props} />)
  })
  test("counts what is typed", () => {
    const { host, state, draw } = show([NgTextarea], '<ww-textarea showCount maxlength="10" [(value)]="text" />', { text: "" })
    type($<HTMLTextAreaElement>(host, "textarea"), "abc")
    draw()
    expect($(host, '[data-slot="textarea-count"]').textContent).toBe("3 / 10")
    expect(state.text).toBe("abc")
  })
})
