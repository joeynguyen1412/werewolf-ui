import { h } from "vue"
import { mount } from "@vue/test-utils"
import { describe, expect, test } from "vitest"

import { ToolCall as ReactToolCall } from "@/registry/werewolf/ui/tool-call"
import { ToolCall } from "@/registry/werewolf/vue/ui/tool-call"
import { expectParity } from "./helpers/parity"

describe("ToolCall", () => {
  test.each([
    ["a finished step with nothing to show", { title: "Search documentation", tool: "search_docs", duration: "420ms" }],
    ["a running step", { title: "Read file", status: "running" }],
    ["a failed step, closed", { title: "Deploy", status: "error", output: "Timed out" }],
    ["an open step with input and output", { title: "Search", tool: "search_docs", input: '{ "q": "tokens" }', output: "3 results", defaultOpen: true }],
    ["a failed step, open, with its own labels and a class", { title: "Deploy", status: "error", output: "Timed out", defaultOpen: true, labels: { output: "Kết quả", error: "Lỗi" }, class: "max-w-md" }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await expectParity(<ReactToolCall {...(rest as { title: string })} className={className as string | undefined} />, ToolCall, props, {}, {
      // A closed step points at details that are not on the page, so the two dangling ids cannot be compared.
      ignore: "defaultOpen" in props ? undefined : /^aria-controls$/,
    })
  })

  test("a custom body in the default slot matches React", async () => {
    await expectParity(
      <ReactToolCall title="Plan" defaultOpen>
        <p>Three steps</p>
      </ReactToolCall>,
      ToolCall,
      { title: "Plan", defaultOpen: true },
      { default: () => h("p", "Three steps") },
    )
  })

  test("the header opens and closes the details", async () => {
    const wrapper = mount(ToolCall, { props: { title: "Search", input: "q" } })
    expect(wrapper.find('[data-slot="tool-call-content"]').exists()).toBe(false)
    await wrapper.find("button").trigger("click")
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([true])
    expect(wrapper.find('[data-slot="tool-call-content"]').attributes("data-state")).toBe("open")
    expect(wrapper.find("button").attributes("aria-expanded")).toBe("true")
  })
})
