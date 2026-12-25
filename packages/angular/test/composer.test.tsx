import { describe, expect, test, vi } from "vitest"
import { IconPaperclip as RClip } from "@tabler/icons-react"

import { Composer as RComposer } from "@/registry/werewolf/ui/composer"
import { sameAsReact } from "./helpers/from-react"

const noop = () => {}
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
    await sameAsReact(<RComposer label="Message" placeholder="Write" name="body" actions={<button type="button" aria-label="Attach"><RClip /></button>} attachments={<span>file.pdf</span>} />, { ignore })
  })

  test("text, reply bar with cancel, Enter disabled", async () => {
    const props = { label: "Message", defaultValue: "Hi", replyTo: { author: "Linh", text: "Lunch?" }, onCancelReply: noop, submitOnEnter: false, labels: { send: "Gửi" } }
    // The field points at the reply text through an id on a span with no data-slot.
    await sameAsReact(<RComposer {...props} />, { ignore: /^(style|aria-describedby)$/ })
  })

  test("pending with a stop button, and disabled", async () => {
    await sameAsReact(<RComposer label="Message" pending onStop={noop} />, { ignore })
    await sameAsReact(<RComposer label="Message" disabled />, { ignore })
    await sameAsReact(<RComposer label="Message" pending />, { ignore })
  })
})
