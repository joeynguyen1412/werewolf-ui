import { describe, test } from "vitest"

import { ToolCall as ReactToolCall } from "@/registry/werewolf/ui/tool-call"
import { sameAsReact } from "./helpers/from-react"

describe("ToolCall", () => {
  test.each([
    ["a finished step with nothing to show", { title: "Search documentation", tool: "search_docs", duration: "420ms" }],
    ["a running step", { title: "Read file", status: "running" }],
    ["a failed step, closed", { title: "Deploy", status: "error", output: "Timed out" }],
    ["an open step with input and output", { title: "Search", tool: "search_docs", input: '{ "q": "tokens" }', output: "3 results", defaultOpen: true }],
    ["a failed step, open, with its own labels and a class", { title: "Deploy", status: "error", output: "Timed out", defaultOpen: true, labels: { output: "Kết quả", error: "Lỗi" }, class: "max-w-md" }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await sameAsReact(<ReactToolCall {...(rest as { title: string })} className={className as string | undefined} />, { ignore: "defaultOpen" in props ? undefined : /^aria-controls$/ })
  })

  test("a custom body and snippet payloads match React", async () => {
    await sameAsReact(<ReactToolCall title={<b>Plan</b>} input={<code>q</code>} defaultOpen>
        <p>Three steps</p>
      </ReactToolCall>)
  })
})
