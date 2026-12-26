import { describe, expect, test } from "vitest"

import { el } from "@/lib/jsx-lite"
import { installCommand } from "@/lib/docs/release"
import { frameworksFor } from "@/lib/frameworks"
import { SPECS } from "@/lib/specs"
import { hasSvelte } from "@/lib/framework-support"
import { iconFile, svelteCode } from "@/lib/svelte-code"

describe("svelteCode", () => {
  test("a component with the parts imported from their folders and each icon from its own file", () => {
    const code = svelteCode([el("ButtonGroup", { "aria-label": "File actions" }, el("Button", { variant: "secondary", leadingIcon: el("IconCopy", { size: 16 }) }, "Duplicate"))])
    expect(code).toBe(
      [
        '<script lang="ts">',
        '  import IconCopy from "@tabler/icons-svelte-runes/icons/copy"',
        '  import { Button } from "$lib/components/ui/button"',
        '  import { ButtonGroup } from "$lib/components/ui/button-group"',
        "</script>",
        "",
        '<ButtonGroup aria-label="File actions">',
        '  <Button variant="secondary">{#snippet leadingIcon()}<IconCopy size={16} />{/snippet}Duplicate</Button>',
        "</ButtonGroup>",
      ].join("\n"),
    )
  })

  test("a class with & in it stays as written, because Tailwind reads the source as text", () => {
    expect(svelteCode([el("Table", { className: "[&_th]:px-sm" })])).toContain('class="[&_th]:px-sm"')
  })

  test("Tabler icon files in kebab case, numbers apart", () => {
    expect(iconFile("IconArrowBackUp")).toBe("arrow-back-up")
    expect(iconFile("IconH1")).toBe("h-1")
  })

  test("props keep their React names, values in braces unless they are strings, React's DOM names as HTML spells them", () => {
    expect(svelteCode([el("Input", { className: "w-64", readOnly: true, defaultValue: 'a"b{c}', maxLength: 40, disabled: false })])).toContain(
      '<Input class="w-64" readonly defaultValue="a&quot;b&#x7B;c&#x7D;" maxlength={40} disabled={false} />',
    )
    expect(svelteCode([el("Rating", { readOnly: true, value: 4 })])).toContain("<Rating readOnly value={4} />")
    expect(svelteCode([el("Slider", { defaultValue: [20, 80], thumbLabels: ["Min", "Max"] })])).toContain('defaultValue={[20, 80]} thumbLabels={["Min", "Max"]}')
  })

  test("a DOM event in lower case, a callback by its name, a state prop with its setter as a bind:", () => {
    expect(svelteCode([el("Token", { removeLabel: "Remove", onRemove: { ref: "removeToken" } }, "Design")])).toContain('<Token removeLabel="Remove" onRemove={removeToken}>Design</Token>')
    const toast = svelteCode([el("Button", { onClick: { call: "toast", args: { title: "Saved", duration: 4000 } } }, "Save")])!
    expect(toast).toContain('<Button onclick={() => toast({ title: "Saved", duration: 4000 })}>Save</Button>')
    expect(toast).toContain('import { toast } from "$lib/components/ui/toast"')
    const menu = svelteCode([el("ContextMenuRadioGroup", { value: { ref: "menuSort" }, onValueChange: { ref: "setMenuSort" } })])!
    expect(menu).toContain("<ContextMenuRadioGroup bind:value={menuSort} />")
    expect(menu).toContain('let menuSort = $state("name")')
  })

  test("asChild is a child snippet that spreads the props on the child", () => {
    expect(svelteCode([el("Button", { asChild: true, variant: "secondary" }, el("a", { href: "/docs" }, "Docs"))])).toContain(
      '<Button variant="secondary">\n  {#snippet child({ props })}\n    <a {...props} href="/docs">Docs</a>\n  {/snippet}\n</Button>',
    )
  })

  test("elements a React item array carries are snippets the script names", () => {
    const steps = svelteCode([el("Stepper", { steps: { ref: "iconSteps" }, current: 1 })])!
    expect(steps).toContain("{#snippet iconStepsCartIcon()}<IconShoppingCart size={16} />{/snippet}")
    expect(steps).toContain('{ id: "cart", label: "Cart", icon: iconStepsCartIcon }')
  })

  test("nothing when the cell uses a part with no Svelte version", () => {
    expect(svelteCode([el("Calendarium", {})])).toBeUndefined()
  })
})

describe("the Svelte framework on a component page", () => {
  test("offered for a component with a Svelte folder, after React and Vue", () => {
    expect(hasSvelte(SPECS.button)).toBe(true)
    expect(frameworksFor(SPECS.button).slice(0, 3)).toEqual(["react", "vue", "svelte"])
    expect(frameworksFor({ ...SPECS.button, name: "no-svelte-folder" })).not.toContain("svelte")
  })

  test("installCommand points newer Svelte components at /r/svelte/<name>.json", () => {
    expect(installCommand("button", "svelte")).toBe("npx werewolf-ui add button")
    expect(installCommand("future-widget", "svelte")).toBe("npx werewolf-ui add https://www.werewolf-ui.dev/r/svelte/future-widget.json")
  })
})
