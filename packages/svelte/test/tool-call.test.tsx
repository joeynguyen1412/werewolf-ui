import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { ToolCall as ReactToolCall } from "@/registry/werewolf/ui/tool-call"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const toolCall = sv(ui("tool-call", "ToolCall"), "<ToolCall {...p} />", "let p = $props()")

describe("ToolCall", () => {
  test.each([
    ["a finished step with nothing to show", { title: "Search documentation", tool: "search_docs", duration: "420ms" }],
    ["a running step", { title: "Read file", status: "running" }],
    ["a failed step, closed", { title: "Deploy", status: "error", output: "Timed out" }],
    ["an open step with input and output", { title: "Search", tool: "search_docs", input: '{ "q": "tokens" }', output: "3 results", defaultOpen: true }],
    ["a failed step, open, with its own labels and a class", { title: "Deploy", status: "error", output: "Timed out", defaultOpen: true, labels: { output: "Kết quả", error: "Lỗi" }, class: "max-w-md" }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await expectParity(<ReactToolCall {...(rest as { title: string })} className={className as string | undefined} />, toolCall, {
      props,
      // A closed step points at details that are not on the page, so the two dangling ids cannot be compared.
      ignore: "defaultOpen" in props ? undefined : /^aria-controls$/,
    })
  })

  test("a custom body and snippet payloads match React", async () => {
    await expectParity(
      <ReactToolCall title={<b>Plan</b>} input={<code>q</code>} defaultOpen>
        <p>Three steps</p>
      </ReactToolCall>,
      sv(
        ui("tool-call", "ToolCall"),
        `<ToolCall defaultOpen>
  {#snippet title()}<b>Plan</b>{/snippet}
  {#snippet input()}<code>q</code>{/snippet}
  <p>Three steps</p>
</ToolCall>`,
      ),
    )
  })

  test("the header opens and closes the details, and the status mark changes in place", async () => {
    const opens: boolean[] = []
    const { host, destroy } = await mountSvelte(
      sv(ui("tool-call", "ToolCall"), `<ToolCall title="Search" input="q" {status} onOpenChange={p.onOpenChange} /><button id="done" onclick={() => (status = "success")}>done</button>`, `let p = $props()\nlet status = $state<"running" | "success">("running")`),
      { onOpenChange: (open: boolean) => opens.push(open) },
    )
    expect(host.querySelector('[data-slot="tool-call-content"]')).toBeNull()
    host.querySelector<HTMLButtonElement>('[data-slot="tool-call-header"]')!.click()
    flushSync()
    expect(opens).toEqual([true])
    expect(host.querySelector('[data-slot="tool-call-content"]')!.getAttribute("data-state")).toBe("open")
    expect(host.querySelector('[data-slot="tool-call-header"]')!.getAttribute("aria-expanded")).toBe("true")
    host.querySelector<HTMLButtonElement>("#done")!.click()
    flushSync()
    const marks = host.querySelectorAll('[data-slot="tool-call-status"] [data-slot="mark"]')
    expect(marks.length).toBe(2)
    expect(marks[1].hasAttribute("data-current")).toBe(true)
    destroy()
  })
})
