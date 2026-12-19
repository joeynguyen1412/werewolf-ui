import { describe, expect, test, vi } from "vitest"
import { h, nextTick, ref } from "vue"
import { mount } from "@vue/test-utils"
import { IconPaperclip as RClip } from "@tabler/icons-react"
import { IconPaperclip as VClip } from "@tabler/icons-vue"

import { Composer as RComposer } from "@/registry/werewolf/ui/composer"
import { Composer as VComposer } from "@/registry/werewolf/vue/ui/composer"
import { expectParity } from "./helpers/parity"

const noop = () => {}

describe("Composer", () => {
  test("empty, with tools and attachments", async () => {
    await expectParity(
      <RComposer label="Message" placeholder="Write" name="body" actions={<button type="button" aria-label="Attach"><RClip /></button>} attachments={<span>file.pdf</span>} />,
      VComposer,
      { label: "Message", placeholder: "Write", name: "body" },
      { actions: () => h("button", { type: "button", "aria-label": "Attach" }, [h(VClip)]), attachments: () => h("span", "file.pdf") },
    )
  })

  test("text, reply bar with cancel, Enter disabled", async () => {
    await expectParity(
      <RComposer label="Message" defaultValue="Hi" replyTo={{ author: "Linh", text: "Lunch?" }} onCancelReply={noop} submitOnEnter={false} labels={{ send: "Gửi" }} />,
      VComposer,
      { label: "Message", defaultValue: "Hi", replyTo: { author: "Linh", text: "Lunch?" }, onCancelReply: noop, submitOnEnter: false, labels: { send: "Gửi" } },
      {},
      // The field points at the reply text through an id on a span with no data-slot.
      { ignore: /^aria-describedby$/ },
    )
  })

  test("pending with a stop button, and disabled", async () => {
    await expectParity(<RComposer label="Message" pending onStop={noop} />, VComposer, { label: "Message", pending: true, onStop: noop })
    await expectParity(<RComposer label="Message" disabled />, VComposer, { label: "Message", disabled: true })
    await expectParity(<RComposer label="Message" pending />, VComposer, { label: "Message", pending: true })
  })

  test("Enter sends and clears, typing starts and stops", async () => {
    vi.useFakeTimers()
    const wrapper = mount(VComposer, { props: { label: "Message", typingTimeout: 1000 }, attachTo: document.body })
    const input = wrapper.find("textarea")
    await input.setValue("Hello")
    expect(wrapper.emitted("typingChange")).toEqual([[true]])
    vi.advanceTimersByTime(1000)
    expect(wrapper.emitted("typingChange")).toEqual([[true], [false]])
    await input.setValue("Hello again")
    await input.trigger("keydown", { key: "Enter" })
    expect(wrapper.emitted("submit")).toEqual([["Hello again"]])
    expect(wrapper.emitted("typingChange")?.at(-1)).toEqual([false])
    await nextTick()
    expect((input.element as HTMLTextAreaElement).value).toBe("")
    await input.trigger("keydown", { key: "Enter" })
    expect(wrapper.emitted("submit")).toHaveLength(1)
    vi.useRealTimers()
    wrapper.unmount()
  })

  test("controlled value and the send button", async () => {
    const text = ref("Draft")
    const onSubmit = vi.fn()
    const wrapper = mount(() => h(VComposer, { label: "Message", value: text.value, "onUpdate:value": (v: string | undefined) => (text.value = v ?? ""), onSubmit }))
    expect(wrapper.find('[data-slot="button"][type="submit"]').attributes("aria-disabled")).toBeUndefined()
    await wrapper.find("form").trigger("submit")
    expect(onSubmit).toHaveBeenCalledWith("Draft")
    expect(text.value).toBe("Draft")
    await wrapper.find("textarea").setValue("  ")
    expect(text.value).toBe("  ")
    expect(wrapper.find('[data-slot="button"][type="submit"]').attributes("aria-disabled")).toBe("true")
  })
})
