import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { AttachmentPreview as ReactAttachmentPreview } from "@/registry/werewolf/ui/attachment-preview"
import { expectParity, mountSvelte, sv, svelteHtml, ui } from "./helpers/parity"

const noop = () => {}
const preview = sv(ui("attachment-preview", "AttachmentPreview"), "<AttachmentPreview {...p} />", "let p = $props()")

describe("AttachmentPreview", () => {
  test.each([
    ["a file with its size", { name: "brief.pdf", type: "application/pdf", fileSize: 482000 }],
    ["an image thumbnail", { name: "photo.jpg", type: "image/jpeg", src: "/p.jpg", fileSize: 1250000 }],
    ["an upload in progress", { name: "notes.txt", progress: 40 }],
    ["an upload of unknown length", { name: "archive.zip", progress: null }],
    ["a failed upload with a link", { name: "deck.key", error: "Too large", href: "#deck" }],
    ["its own labels, size format and class", { name: "song.mp3", type: "audio/mpeg", fileSize: 3000, progress: 10, labels: { uploading: "Đang tải {name}" }, formatSize: () => "3 kB", class: "w-80" }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await expectParity(<ReactAttachmentPreview {...(rest as { name: string })} className={className as string | undefined} />, preview, { props })
  })

  test("onRemove shows the remove button, named with the file and the error", async () => {
    const props = { name: "a.pdf", error: "Failed", onRemove: noop, labels: { remove: "Bỏ {name}" } }
    await expectParity(<ReactAttachmentPreview {...props} />, preview, { props })
    expect(await svelteHtml(preview, { name: "a.pdf" })).not.toContain("<button")
    let removed = 0
    const { host, destroy } = await mountSvelte(preview, { name: "a.pdf", onRemove: () => removed++ })
    host.querySelector("button")!.click()
    flushSync()
    expect(removed).toBe(1)
    destroy()
  })
})
