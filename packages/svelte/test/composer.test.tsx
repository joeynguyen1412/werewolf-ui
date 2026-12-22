import { describe, expect, test, vi } from "vitest"
import { flushSync } from "svelte"
import { IconPaperclip as RClip } from "@tabler/icons-react"

import { Composer as RComposer } from "@/registry/werewolf/ui/composer"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const noop = () => {}
const composer = sv(ui("composer", "Composer"), `<Composer {...p} />`, "let p = $props()")
// The field's height is set once it is on the page; React's server markup has none.
const ignore = /^style$/

function type(input: HTMLTextAreaElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event("input", { bubbles: true }))
  flushSync()
}

function enter(input: HTMLTextAreaElement) {
  input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
  flushSync()
}

describe("Composer", () => {
  test("empty, with tools and attachments", async () => {
    await expectParity(
      <RComposer label="Message" placeholder="Write" name="body" actions={<button type="button" aria-label="Attach"><RClip /></button>} attachments={<span>file.pdf</span>} />,
      sv(
        [ui("composer", "Composer"), `import IconPaperclip from "@tabler/icons-svelte-runes/icons/paperclip"`],
        `<Composer label="Message" placeholder="Write" name="body">
          {#snippet actions()}<button type="button" aria-label="Attach"><IconPaperclip /></button>{/snippet}
          {#snippet attachments()}<span>file.pdf</span>{/snippet}
        </Composer>`,
      ),
      { ignore },
    )
  })

  test("text, reply bar with cancel, Enter disabled", async () => {
    const props = { label: "Message", defaultValue: "Hi", replyTo: { author: "Linh", text: "Lunch?" }, onCancelReply: noop, submitOnEnter: false, labels: { send: "Gửi" } }
    // The field points at the reply text through an id on a span with no data-slot.
    await expectParity(<RComposer {...props} />, composer, { props, ignore: /^(style|aria-describedby)$/ })
  })

  test("pending with a stop button, and disabled", async () => {
    await expectParity(<RComposer label="Message" pending onStop={noop} />, composer, { props: { label: "Message", pending: true, onStop: noop }, ignore })
    await expectParity(<RComposer label="Message" disabled />, composer, { props: { label: "Message", disabled: true }, ignore })
    await expectParity(<RComposer label="Message" pending />, composer, { props: { label: "Message", pending: true }, ignore })
  })

  test("Enter sends and clears, typing starts and stops", async () => {
    vi.useFakeTimers()
    try {
      const typing: boolean[] = []
      const sent: string[] = []
      const { host, destroy } = await mountSvelte(composer, { label: "Message", typingTimeout: 1000, onTypingChange: (t: boolean) => typing.push(t), onSubmit: (v: string) => sent.push(v) })
      const input = host.querySelector("textarea")!
      type(input, "Hello")
      expect(typing).toEqual([true])
      vi.advanceTimersByTime(1000)
      expect(typing).toEqual([true, false])
      type(input, "Hello again")
      enter(input)
      expect(sent).toEqual(["Hello again"])
      expect(typing.at(-1)).toBe(false)
      expect(input.value).toBe("")
      enter(input)
      expect(sent).toHaveLength(1)
      destroy()
    } finally {
      vi.useRealTimers()
    }
  })

  test("bind:value, the send button, and the reply bar's cancel", async () => {
    const sent: string[] = []
    const cancels: number[] = []
    const { host, destroy } = await mountSvelte(
      sv(
        ui("composer", "Composer"),
        `<Composer label="Message" bind:value {onSubmit} replyTo={{ author: "Linh", text: "Lunch?" }} onCancelReply={() => cancels.push(1)} /><output>{value}</output>`,
        `let { onSubmit, cancels }: { onSubmit: (v: string) => void; cancels: number[] } = $props()\nlet value = $state("Draft")`,
      ),
      { onSubmit: (v: string) => sent.push(v), cancels },
    )
    const send = host.querySelector<HTMLButtonElement>('[data-slot="button"][type="submit"]')!
    expect(send.getAttribute("aria-disabled")).toBeNull()
    expect(host.querySelector("textarea")!.getAttribute("aria-describedby")).toBe(host.querySelector('[data-slot="composer-reply"] span[id]')!.id)
    send.click()
    flushSync()
    expect(sent).toEqual(["Draft"])
    expect(host.querySelector("output")!.textContent).toBe("")
    expect(document.activeElement).toBe(host.querySelector("textarea"))
    type(host.querySelector("textarea")!, "  ")
    expect(host.querySelector("output")!.textContent).toBe("  ")
    expect(send.getAttribute("aria-disabled")).toBe("true")
    host.querySelector<HTMLButtonElement>('[aria-label="Cancel reply"]')!.click()
    expect(cancels).toEqual([1])
    destroy()
  })

  test("the stop button stops and never sends", async () => {
    const stops: number[] = []
    const sent: string[] = []
    const { host, destroy } = await mountSvelte(composer, { label: "Message", defaultValue: "Hi", pending: true, onStop: () => stops.push(1), onSubmit: (v: string) => sent.push(v) })
    const button = host.querySelector<HTMLButtonElement>('[aria-label="Stop"]')!
    expect(button.type).toBe("button")
    button.click()
    flushSync()
    expect(stops).toEqual([1])
    expect(sent).toEqual([])
    destroy()
  })
})
