import { mount } from "@vue/test-utils"
import { describe, expect, test } from "vitest"

import { AttachmentPreview as ReactAttachmentPreview } from "@/registry/werewolf/ui/attachment-preview"
import { AttachmentPreview } from "@/registry/werewolf/vue/ui/attachment-preview"
import { expectParity, vueHtml } from "./helpers/parity"

const noop = () => {}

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
    await expectParity(<ReactAttachmentPreview {...(rest as { name: string })} className={className as string | undefined} />, AttachmentPreview, props)
  })

  test("@remove shows the remove button, named with the file and the error", async () => {
    await expectParity(<ReactAttachmentPreview name="a.pdf" error="Failed" onRemove={noop} labels={{ remove: "Bỏ {name}" }} />, AttachmentPreview, { name: "a.pdf", error: "Failed", onRemove: noop, labels: { remove: "Bỏ {name}" } })
    expect(await vueHtml(AttachmentPreview, { name: "a.pdf" })).not.toContain("<button")
    const wrapper = mount(AttachmentPreview, { props: { name: "a.pdf", onRemove: noop }, attrs: {} })
    let removed = 0
    await wrapper.setProps({ onRemove: () => removed++ })
    await wrapper.find("button").trigger("click")
    expect(removed).toBe(1)
  })
})
