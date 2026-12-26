import { describe, expect, test } from "vitest"

import { el } from "@/lib/jsx-lite"
import { installCommand } from "@/lib/docs/release"
import { frameworksFor } from "@/lib/frameworks"
import { SPECS } from "@/lib/specs"
import { hasVue } from "@/lib/framework-support"
import { vueCode } from "@/lib/vue-code"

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

  test("a class with & in it stays as written, because Tailwind reads the source as text", () => {
    expect(vueCode([el("Table", { className: "[&_th]:px-sm" })])).toContain('class="[&_th]:px-sm"')
  })

  test("props in kebab case, values bound unless they are strings, React's DOM names as HTML spells them", () => {
    const code = vueCode([el("Input", { className: "w-64", readOnly: true, defaultValue: "a\"b", maxLength: 40, disabled: false, tabIndex: 0 })])!
    expect(code).toContain('<Input class="w-64" readonly default-value="a&quot;b" :maxlength="40" :disabled="false" :tabindex="0" />')
    expect(vueCode([el("Textarea", { readOnly: true, rows: 4 })])).toContain('<Textarea readonly :rows="4" />')
    expect(vueCode([el("Rating", { readOnly: true, value: 4 })])).toContain('<Rating read-only :value="4" />')
    expect(vueCode([el("Slider", { defaultValue: [20, 80], thumbLabels: ["Min", "Max's"] })])).toContain(`:default-value="[20, 80]" :thumb-labels="['Min', 'Max\\'s']"`)
  })

  test("text next to other content stays on its line, so the template adds no space JSX would not", () => {
    const code = vueCode([el("p", {}, "Every token points to a value", el("Citation", { index: 1, title: "Tokens" }), ".")])!
    expect(code).toContain('<p>Every token points to a value<Citation :index="1" title="Tokens" />.</p>')
  })

  test("a handler is an event, a state prop with its setter is a v-model, and the script declares what React declares", () => {
    expect(vueCode([el("Token", { removeLabel: "Remove", onRemove: { ref: "removeToken" } }, "Design")])).toContain('<Token remove-label="Remove" @remove="removeToken">Design</Token>')
    expect(vueCode([el("ColorPicker", { onValueChange: { ref: "previewColor" }, onValueCommit: { ref: "saveColor" } })])).toContain('@update:value="previewColor" @commit="saveColor"')
    expect(vueCode([el("MessageActions", { onPinnedChange: { ref: "setPinned" } })])).toContain('@pinned-change="setPinned"')
    const toast = vueCode([el("Button", { onClick: { call: "toast", args: { title: "Saved", duration: 4000 } } }, "Save")])!
    expect(toast).toContain(`<Button @click="toast({ title: 'Saved', duration: 4000 })">Save</Button>`)
    expect(toast).toContain('import { toast } from "@/components/ui/toast"')
    const menu = vueCode([el("ContextMenuRadioGroup", { value: { ref: "menuSort" }, onValueChange: { ref: "setMenuSort" } })])!
    expect(menu).toContain('<ContextMenuRadioGroup v-model:value="menuSort" />')
    expect(menu).toContain('import { ref } from "vue"')
    expect(menu).toContain('const menuSort = ref("name")')
    expect(vueCode([el("GroupAvatar", { members: { ref: "designTeam" } })])).toContain('const designTeam = [{ name: "Linh Tran" }')
  })

  test("elements a React item array carries are slots in Vue", () => {
    const steps = vueCode([el("Stepper", { steps: { ref: "iconSteps" }, current: 1 })])!
    expect(steps).toContain('<template #icon="{ step }"><component :is="iconStepsIcons[step.id]" :size="16" /></template>')
    expect(steps).toContain("const iconStepsIcons: Record<string, Component> = { cart: IconShoppingCart")
    expect(steps).not.toContain("icon: <")
    const tasks = vueCode([el("Checklist", { items: { ref: "setupTaskActions" } })])!
    expect(tasks).toContain('<Button size="sm" variant="secondary">{{ setupTaskActionsLabels[item.id] }}</Button>')
    expect(tasks).toContain('const setupTaskActionsLabels: Record<string, string> = { profile: "Upload"')
  })

  test("nothing when the cell uses a part with no Vue version", () => {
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

  test("installCommand points newer Vue components at /r/vue/<name>.json", () => {
    expect(installCommand("button", "vue")).toBe("npx werewolf-ui add button")
    expect(installCommand("future-widget", "react")).toBe("npx werewolf-ui add https://www.werewolf-ui.dev/r/future-widget.json")
    expect(installCommand("future-widget", "vue")).toBe("npx werewolf-ui add https://www.werewolf-ui.dev/r/vue/future-widget.json")
  })
})
