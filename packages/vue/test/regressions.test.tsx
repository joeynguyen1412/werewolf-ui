import { afterEach, describe, expect, test, vi } from "vitest"
import { defineComponent, h, nextTick, ref } from "vue"
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils"

import { AgentBridge, type AgentBridgeApi, type AgentRequest } from "@/registry/werewolf/vue/lib/agent-bridge"
import { Checkbox } from "@/registry/werewolf/vue/ui/checkbox"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/werewolf/vue/ui/collapsible"
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@/registry/werewolf/vue/ui/context-menu"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/registry/werewolf/vue/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/registry/werewolf/vue/ui/dropdown-menu"
import { Input } from "@/registry/werewolf/vue/ui/input"
import { Link } from "@/registry/werewolf/vue/ui/link"
import { PhoneInput } from "@/registry/werewolf/vue/ui/phone-input"
import { SortableList, SortableListItem } from "@/registry/werewolf/vue/ui/sortable-list"
import { Switch } from "@/registry/werewolf/vue/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/vue/ui/toggle-group"

const bridge = () => (window as Window & { __werewolfAgentBridge?: AgentBridgeApi }).__werewolfAgentBridge
const wrappers: VueWrapper[] = []
function track<T extends VueWrapper>(wrapper: T): T {
  wrappers.push(wrapper)
  return wrapper
}

afterEach(() => {
  while (wrappers.length) wrappers.pop()?.unmount()
  document.body.innerHTML = ""
})

describe("Vue component regressions", () => {
  test("Link asChild with external keeps the external icon inside the single child link and guards target=_blank", () => {
    const RouterAnchor = defineComponent({
      props: { to: { type: String, required: true } },
      setup(props, { attrs, slots }) {
        return () => h("a", { ...attrs, href: props.to }, slots.default?.())
      },
    })
    const wrapper = mount(Link, {
      props: { asChild: true, external: true },
      slots: {
        default: () => h(RouterAnchor, { to: "https://example.com", target: "_blank" }, () => "Docs"),
      },
    })
    const anchor = wrapper.get("a")
    expect(anchor.attributes("rel")).toContain("noopener")
    expect(anchor.attributes("rel")).toContain("noreferrer")
    expect(anchor.find("svg").exists()).toBe(true)
    expect(wrapper.element.tagName).toBe("A")
  })

  test("CollapsibleContent with forceMount stays hidden in the DOM when closed", async () => {
    const wrapper = mount(Collapsible, {
      props: { defaultOpen: false },
      slots: {
        default: () => [
          h(CollapsibleTrigger, null, () => "Details"),
          h(CollapsibleContent, { forceMount: true }, () => "Secret body"),
        ],
      },
    })
    const panel = wrapper.get('[data-slot="collapsible-content"]')
    expect(panel.attributes("hidden")).toBeDefined()
    await wrapper.get('[data-slot="collapsible-trigger"]').trigger("click")
    expect(panel.attributes("hidden")).toBeUndefined()
  })

  test("Checkbox and Switch with label forward attributes and AgentBridge risk to the control", async () => {
    const clicks = vi.fn()
    const risks: [string, string | undefined][] = []
    const wrapper = track(
      mount(
        {
          render: () =>
            h(
              AgentBridge,
              {
                allow: (req: AgentRequest) => {
                  risks.push([req.name, req.risk])
                  return true
                },
              },
              () => [
                h(Checkbox, { label: "Delete data", "data-agent-risk": "destructive", "aria-invalid": "true", onClick: clicks }),
                h(Switch, { label: "Maintenance mode", "data-agent-risk": "destructive" }),
              ],
            ),
        },
        { attachTo: document.body },
      ),
    )
    await flushPromises()
    const checkbox = wrapper.get('[data-slot="checkbox"]')
    expect(checkbox.attributes("aria-invalid")).toBe("true")
    expect(checkbox.attributes("data-agent-risk")).toBe("destructive")
    await checkbox.trigger("click")
    expect(clicks).toHaveBeenCalledTimes(1)

    const api = bridge()!
    await api.invoke("Delete data", "toggle")
    await api.invoke("Maintenance mode", "toggle")
    expect(risks).toEqual([
      ["Delete data", "destructive"],
      ["Maintenance mode", "destructive"],
    ])
  })

  test("Input supports type=file and controlled reset to undefined", async () => {
    const value = ref<string | undefined>("hello")
    const wrapper = mount({
      setup: () => () => [
        h(Input, {
          "aria-label": "Greeting",
          modelValue: value.value,
          "onUpdate:modelValue": (next: string) => {
            value.value = next
          },
        }),
        h(Input, { "aria-label": "Upload", type: "file" }),
      ],
    })
    const textInput = wrapper.get<HTMLInputElement>('input[aria-label="Greeting"]')
    expect(textInput.element.value).toBe("hello")
    value.value = undefined
    await nextTick()
    expect(textInput.element.value).toBe("")
    const fileInput = wrapper.get<HTMLInputElement>('input[type="file"]')
    expect(fileInput.attributes("value")).toBeUndefined()
  })

  test("ToggleGroup single with defaultValue clears aria-checked when the active item is deselected", async () => {
    const wrapper = mount(ToggleGroup, {
      props: { type: "single", defaultValue: "left", "aria-label": "Alignment" },
      slots: {
        default: () => [
          h(ToggleGroupItem, { value: "left", "aria-label": "Left" }, () => "L"),
          h(ToggleGroupItem, { value: "right", "aria-label": "Right" }, () => "R"),
        ],
      },
    })
    const left = wrapper.findAll('[data-slot="toggle-group-item"]')[0]
    expect(left.attributes("aria-checked")).toBe("true")
    await left.trigger("click")
    expect(left.attributes("aria-checked")).toBe("false")
  })

  test("SortableList reorders items cleanly even when callers omit explicit keys", async () => {
    const order = ref(["a", "b", "c"])
    const wrapper = mount({
      setup: () => () =>
        h(
          SortableList,
          {
            label: "Columns",
            value: order.value,
            "onUpdate:value": (next: string[]) => {
              order.value = next
            },
          },
          () => [
            h(SortableListItem, { value: "a", label: "Name" }),
            h(SortableListItem, { value: "b", label: "Role" }),
            h(SortableListItem, { value: "c", label: "Status" }),
          ],
        ),
    })
    order.value = ["b", "a", "c"]
    await nextTick()
    const labels = wrapper.findAll('[data-slot="sortable-list-item"]').map((item) => item.text())
    expect(labels).toEqual(["Role", "Name", "Status"])
  })

  test("PhoneInput country popup works inside a modal Dialog and Escape closes the popup before the Dialog", async () => {
    const dialogOpen = ref(true)
    track(
      mount(
        {
          setup: () => () =>
            h(
              Dialog,
              {
                open: dialogOpen.value,
                "onUpdate:open": (next: boolean | undefined) => {
                  dialogOpen.value = Boolean(next)
                },
              },
              () =>
                h(DialogContent, null, () => [
                  h(DialogTitle, null, () => "Contact"),
                  h(DialogDescription, null, () => "Enter your phone number."),
                  h(PhoneInput, { defaultCountry: "VN", countries: ["VN", "US"] }),
                ]),
            ),
        },
        { attachTo: document.body },
      ),
    )
    await flushPromises()
    const dialogEl = document.body.querySelector<HTMLElement>('[data-slot="dialog-content"]')!
    dialogEl.querySelector<HTMLElement>('[data-slot="phone-input-country"]')!.click()
    await flushPromises()
    const popup = dialogEl.querySelector<HTMLElement>('[data-slot="phone-input-content"]')
    expect(popup).not.toBeNull()
    const search = dialogEl.querySelector<HTMLElement>('[data-slot="phone-input-search-input"]')!
    search.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
    await flushPromises()
    expect(dialogEl.querySelector('[data-slot="phone-input-content"]')).toBeNull()
    expect(dialogOpen.value).toBe(true)
  })

  test("ContextMenu does not hijack a nested DropdownMenu inside AgentBridge", async () => {
    track(
      mount(
        {
          render: () =>
            h(AgentBridge, { allow: () => true }, () =>
              h(ContextMenu, null, () => [
                h(ContextMenuTrigger, { asChild: true }, () =>
                  h("div", { "aria-label": "Canvas" }, [
                    h(DropdownMenu, null, () => [
                      h(DropdownMenuTrigger, { asChild: true }, () => h("button", { type: "button" }, "More actions")),
                      h(DropdownMenuContent, null, () => [h(DropdownMenuItem, null, () => "Duplicate")]),
                    ]),
                  ]),
                ),
                h(ContextMenuContent, null, () => [h(ContextMenuItem, null, () => "Paste")]),
              ]),
            ),
        },
        { attachTo: document.body },
      ),
    )
    await flushPromises()
    const api = bridge()!
    const names = api.snapshot().map((entry) => `${entry.kind}:${entry.name}`)
    expect(names).toContain("contextmenu:Canvas")
    expect(names).toContain("menu:More actions")
  })
})
