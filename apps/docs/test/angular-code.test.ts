import { describe, expect, test } from "vitest"

import { angularCode } from "@/lib/angular-code"
import { CLI_FRAMEWORKS, installCommand } from "@/lib/docs/release"
import { hasAngular } from "@/lib/framework-support"
import { frameworksFor } from "@/lib/frameworks"
import { el } from "@/lib/jsx-lite"
import { SPECS } from "@/lib/specs"

describe("angularCode", () => {
  test("a component with the parts imported from their files, the icons as fields and an element prop as a template", () => {
    const code = angularCode([el("ButtonGroup", { "aria-label": "File actions" }, el("Button", { variant: "secondary", leadingIcon: el("IconCopy", { size: 16 }) }, "Duplicate"))])
    expect(code).toBe(
      [
        'import { Component } from "@angular/core"',
        'import { IconCopy } from "@tabler/icons-angular"',
        'import { Button } from "@/components/ui/button"',
        'import { ButtonGroup } from "@/components/ui/button-group"',
        'import { Icon } from "@/lib/icon"',
        "",
        "@Component({",
        '  selector: "app-example",',
        "  imports: [Button, ButtonGroup, Icon],",
        "  template: `",
        '    <div wwButtonGroup aria-label="File actions">',
        '      <button wwButton variant="secondary"><ng-template #leadingIcon><svg [wwIcon]="IconCopy" size="16"></svg></ng-template>Duplicate</button>',
        "    </div>",
        "  `,",
        "})",
        "export class Example {",
        "  readonly IconCopy = IconCopy",
        "}",
      ].join("\n"),
    )
  })

  test("a class with & in it stays as written, because Tailwind reads the source as text", () => {
    expect(angularCode([el("Table", { className: "[&_th]:px-sm" })])).toContain('class="[&_th]:px-sm"')
  })

  test("props keep their React names, a value is a binding unless it is a string, React's DOM names as HTML spells them", () => {
    expect(angularCode([el("Input", { className: "w-64", readOnly: true, defaultValue: 'a"b', maxLength: 40, disabled: false })])).toContain(
      '<ww-input class="w-64" readonly value="a&quot;b" [maxlength]="40" [disabled]="false" />',
    )
    expect(angularCode([el("Slider", { defaultValue: [20, 80], thumbLabels: ["Min", "Max"] })])).toContain("<ww-slider [value]=\"[20, 80]\" [thumbLabels]=\"['Min', 'Max']\" />")
  })

  test("a DOM event by its name, a callback without its on, a state prop with its setter as a two-way binding", () => {
    expect(angularCode([el("Token", { removeLabel: "Remove", onRemove: { ref: "removeToken" } }, "Design")])).toContain('<span wwToken removeLabel="Remove" (remove)="removeToken($event)">Design</span>')
    const toast = angularCode([el("Button", { onClick: { call: "toast", args: { title: "Saved", duration: 4000 } } }, "Save")])!
    expect(toast).toContain("<button wwButton (click)=\"toast({ title: 'Saved', duration: 4000 })\">Save</button>")
    expect(toast).toContain("  readonly toast = toast\n")
    const menu = angularCode([el("ContextMenuRadioGroup", { value: { ref: "menuSort" }, onValueChange: { ref: "setMenuSort" } })])!
    expect(menu).toContain('<div wwContextMenuRadioGroup [(value)]="menuSort"></div>')
    expect(menu).toContain('  readonly menuSort = signal("name")')
  })

  test("asChild puts the attribute on the child's own tag", () => {
    expect(angularCode([el("Button", { asChild: true, variant: "secondary" }, el("a", { href: "/docs" }, "Docs"))])).toContain('<a wwButton variant="secondary" href="/docs">Docs</a>')
  })

  test("elements a React item array carries are the icon itself", () => {
    expect(angularCode([el("Stepper", { steps: { ref: "iconSteps" }, current: 1 })])).toContain('{ id: "cart", label: "Cart", icon: IconShoppingCart }')
  })

  test("nothing when the cell uses a part with no Angular version", () => {
    expect(angularCode([el("Calendarium", {})])).toBeUndefined()
  })
})

describe("the Angular framework on a component page", () => {
  test("offered for a component with an Angular file, after the other web frameworks", () => {
    expect(hasAngular(SPECS.button)).toBe(true)
    expect(frameworksFor(SPECS.button).slice(0, 4)).toEqual(["react", "vue", "svelte", "angular"])
    expect(frameworksFor({ ...SPECS.button, name: "no-angular-file" })).not.toContain("angular")
  })

  test("installCommand names the registry URL until the published CLI installs into Angular apps", () => {
    const url = "npx werewolf-ui add https://www.werewolf-ui.dev/r/angular"
    expect(installCommand("button", "angular")).toBe(CLI_FRAMEWORKS.includes("angular") ? "npx werewolf-ui add button" : `${url}/button.json`)
    expect(installCommand("future-widget", "angular")).toBe(`${url}/future-widget.json`)
  })
})
