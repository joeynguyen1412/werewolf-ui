import { describe, expect, test, vi } from "vitest"
import { flushSync } from "svelte"

import { CodeBlock as RCodeBlock } from "@/registry/werewolf/ui/code-block"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const code = `import { Button } from "@/components/ui/button"\n\n// Say hi\nexport function Hi() {\n  return <Button variant="ghost">Hi {1}</Button>\n}\n`
const block = sv(ui("code-block", "CodeBlock"), "<CodeBlock {...p} />", "let p = $props()")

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
      const { react, svelte } = await expectParity(<RCodeBlock {...(props as { code: string })} />, block, { props, ignore: /^aria-labelledby$/ })
      // Inside <pre> every space shows, so the text must match character for character.
      const pre = (html: string) => /<pre[^>]*>([\s\S]*)<\/pre>/.exec(html)![1].replace(/<[^>]+>/g, "").replaceAll("&quot;", '"').replaceAll("&#x27;", "'")
      expect(pre(svelte)).toBe(pre(react))
    })

  test("a custom highlighter", async () => {
    const highlight = (text: string) => text.split("\n").map((line) => [{ text: line, className: "text-text-blue" }])
    await expectParity(<RCodeBlock code={"a\nb"} highlight={highlight} />, block, { props: { code: "a\nb", highlight } })
  })

  test("the header names the code region, wrap toggles, and copy calls onCopy and says so", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    const wraps: boolean[] = []
    const copies: string[] = []
    const { host, destroy } = await mountSvelte(block, { code: "x", filename: "a.ts", showWrapButton: true, onWrapChange: (w: boolean) => wraps.push(w), onCopy: (c: string) => copies.push(c) })
    const id = host.querySelector('[data-slot="code-block-header"] > span')!.id
    expect(host.querySelector('[data-slot="code-block-content"]')!.getAttribute("aria-labelledby")).toBe(id)
    host.querySelector<HTMLButtonElement>('[data-slot="code-block-wrap"]')!.click()
    flushSync()
    expect(host.querySelector('[data-slot="code-block"]')!.getAttribute("data-wrap")).toBe("true")
    expect(wraps).toEqual([true])
    host.querySelector<HTMLButtonElement>('[data-slot="code-block-copy"]')!.click()
    await new Promise((resolve) => setTimeout(resolve))
    flushSync()
    expect(writeText).toHaveBeenCalledWith("x")
    expect(copies).toEqual(["x"])
    expect(host.querySelector('[data-slot="code-block-status"]')!.textContent).toBe("Copied")
    expect(host.querySelector('[data-slot="code-block-copy"]')!.getAttribute("aria-label")).toBe("Copied")
    destroy()
  })
})
