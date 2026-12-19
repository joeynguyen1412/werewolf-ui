import { describe, expect, test, vi } from "vitest"
import { mount } from "@vue/test-utils"

import { CodeBlock as RCodeBlock } from "@/registry/werewolf/ui/code-block"
import { CodeBlock as VCodeBlock } from "@/registry/werewolf/vue/ui/code-block"
import { expectParity } from "./helpers/parity"

const code = `import { Button } from "@/components/ui/button"\n\n// Say hi\nexport function Hi() {\n  return <Button variant="ghost">Hi {1}</Button>\n}\n`

describe("CodeBlock", () => {
  const cases: Record<string, Record<string, unknown>> = {
    "header, numbers, highlights, both buttons": { code, language: "tsx", filename: "hi.tsx", showLineNumbers: true, startLine: 9, highlightLines: [10, 12], showWrapButton: true, labels: { copy: "Sao chép" } },
    "no header, floating copy, plain variant": { code: "npm i werewolf-ui # add", language: "bash", showLanguage: false, variant: "plain", size: "sm" },
    "no header, two floating buttons, max height": { code: '{ "a": 1, "b": true }', language: "json", showLanguage: false, showWrapButton: true, maxHeight: "20lh", size: "lg" },
    "plain text, wrapped, no buttons": { code: "a <b> c\nd", language: "css", highlight: false, defaultWrap: true, showCopyButton: false, variant: "surface" },
    "unknown language": { code: "x = 1", language: "python" },
  }
  for (const [name, props] of Object.entries(cases))
    test(name, async () => {
      // The header names the code through an id on a span with no data-slot, so the pointer is checked below.
      await expectParity(<RCodeBlock {...(props as { code: string })} />, VCodeBlock, props, {}, { ignore: /^aria-labelledby$/ })
    })

  test("a custom highlighter", async () => {
    const highlight = (text: string) => text.split("\n").map((line) => [{ text: line, className: "text-text-blue" }])
    await expectParity(<RCodeBlock code={"a\nb"} highlight={highlight} />, VCodeBlock, { code: "a\nb", highlight })
  })

  test("the header names the code region", () => {
    const wrapper = mount(VCodeBlock, { props: { code: "x", filename: "a.ts" } })
    const id = wrapper.find('[data-slot="code-block-header"] > span').attributes("id")
    expect(wrapper.find('[data-slot="code-block-content"]').attributes("aria-labelledby")).toBe(id)
  })

  test("wrap toggles, copy emits and says so", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    const wrapper = mount(VCodeBlock, { props: { code: "x", showWrapButton: true } })
    await wrapper.find('[data-slot="code-block-wrap"]').trigger("click")
    expect(wrapper.attributes("data-wrap")).toBe("true")
    expect(wrapper.emitted("update:wrap")).toEqual([[true]])
    await wrapper.find('[data-slot="code-block-copy"]').trigger("click")
    await new Promise((resolve) => setTimeout(resolve))
    expect(writeText).toHaveBeenCalledWith("x")
    expect(wrapper.emitted("copy")).toEqual([["x"]])
    expect(wrapper.find('[data-slot="code-block-status"]').text()).toBe("Copied")
    expect(wrapper.find('[data-slot="code-block-copy"]').attributes("aria-label")).toBe("Copied")
  })
})
