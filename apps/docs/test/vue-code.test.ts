import { describe, expect, test } from "vitest"

import { el } from "@/lib/jsx-lite"
import { frameworksFor } from "@/lib/frameworks"
import { SPECS } from "@/lib/specs"
import { hasVue, vueCode } from "@/lib/vue-code"

describe("vueCode", () => {
  test("a single-file component with the parts imported from their folders and the icons from Tabler's Vue package", () => {
    const code = vueCode([el("ButtonGroup", { "aria-label": "File actions" }, el("Button", { variant: "secondary", leadingIcon: el("IconCopy", { size: 16 }) }, "Duplicate"))])
    expect(code).toBe(
      [
        '<script setup lang="ts">',
        'import { IconCopy } from "@tabler/icons-vue"',
        'import { Button } from "@/components/ui/button"',
        'import { ButtonGroup } from "@/components/ui/button-group"',
        "</script>",
        "",
        "<template>",
        '  <ButtonGroup aria-label="File actions">',
        '    <Button variant="secondary"><template #leading-icon><IconCopy :size="16" /></template>Duplicate</Button>',
        "  </ButtonGroup>",
        "</template>",
      ].join("\n"),
    )
  })

  test("props in kebab case, values bound unless they are strings, React's DOM names as HTML spells them", () => {
    const code = vueCode([el("Input", { className: "w-64", readOnly: true, defaultValue: "a\"b", maxLength: 40, disabled: false, tabIndex: 0 })])!
    expect(code).toContain('<Input class="w-64" readonly default-value="a&quot;b" :maxlength="40" :disabled="false" :tabindex="0" />')
    expect(vueCode([el("Rating", { readOnly: true, value: 4 })])).toContain('<Rating read-only :value="4" />')
    expect(vueCode([el("Slider", { defaultValue: [20, 80], thumbLabels: ["Min", "Max's"] })])).toContain(`:default-value="[20, 80]" :thumb-labels="['Min', 'Max\\'s']"`)
  })

  test("text next to other content stays on its line, so the template adds no space JSX would not", () => {
    const code = vueCode([el("p", {}, "Every token points to a value", el("Citation", { index: 1, title: "Tokens" }), ".")])!
    expect(code).toContain('<p>Every token points to a value<Citation :index="1" title="Tokens" />.</p>')
  })

  test("nothing when the cell needs a script of its own or a part with no Vue version", () => {
    expect(vueCode([el("Button", { onClick: { ref: "save" } }, "Save")])).toBeUndefined()
    expect(vueCode([el("Button", { onClick: { call: "toast", args: { title: "Saved" } } }, "Save")])).toBeUndefined()
    expect(vueCode([el("Calendarium", {})])).toBeUndefined()
  })

  test("Vietnamese pages get the same sample text as the React code", () => {
    expect(vueCode([el("Button", {}, "Save")], "vi")).toBe(vueCode([el("Button", {}, "Lưu")], "vi"))
  })
})

describe("the Vue framework on a component page", () => {
  test("offered only for a component with a Vue folder, after React", () => {
    expect(hasVue(SPECS.button)).toBe(true)
    expect(frameworksFor(SPECS.button).slice(0, 2)).toEqual(["react", "vue"])
    // Every component has a Vue folder, so a spec under a name with none stands in for one without.
    const without = { ...SPECS.button, name: "no-vue-folder" }
    expect(frameworksFor(without)).not.toContain("vue")
  })
})
