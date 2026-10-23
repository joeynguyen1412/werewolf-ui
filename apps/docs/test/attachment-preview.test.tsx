// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/attachment-preview.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { AttachmentPreview, formatFileSize } from "@/registry/werewolf/ui/attachment-preview"

const attachmentSpec = spec as ComponentSpec
const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}
const slot = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`)

describe("AttachmentPreview", () => {
  test("shows the name and the size, with a decorative type icon", () => {
    const out = dom(<AttachmentPreview name="brief.pdf" type="application/pdf" fileSize={482000} />)
    expect(slot(out, "attachment-preview-name")?.textContent).toBe("brief.pdf")
    expect(slot(out, "attachment-preview-meta")?.textContent).toBe("482 KB")
    const icon = slot(out, "attachment-preview-thumbnail")!.querySelector("svg")!
    expect(icon.getAttribute("aria-hidden")).toBe("true")
    expect(icon.getAttribute("class")).toContain("tabler-icon-file-type-pdf")
  })

  test("picks the icon from the type, or from the extension without one", () => {
    const iconOf = (node: React.ReactElement) => slot(dom(node), "attachment-preview-thumbnail")!.querySelector("svg")!.getAttribute("class")
    expect(iconOf(<AttachmentPreview name="a.png" type="image/png" />)).toContain("tabler-icon-photo")
    expect(iconOf(<AttachmentPreview name="a.mov" type="video/quicktime" />)).toContain("tabler-icon-video")
    expect(iconOf(<AttachmentPreview name="assets.zip" />)).toContain("tabler-icon-file-zip")
    expect(iconOf(<AttachmentPreview name="notes.md" />)).toContain("tabler-icon-file-text")
    expect(iconOf(<AttachmentPreview name="data.bin" />)).toContain("tabler-icon-file")
  })

  test("formats sizes in decimal units", () => {
    expect(formatFileSize(999)).toBe("999 B")
    expect(formatFileSize(1500)).toBe("1.5 KB")
    expect(formatFileSize(1_250_000)).toBe("1.3 MB")
    expect(formatFileSize(12_400_000)).toBe("12 MB")
    expect(formatFileSize(3_000_000_000)).toBe("3.0 GB")
    const out = dom(<AttachmentPreview name="a.txt" fileSize={2048} formatSize={(bytes) => `${bytes} byte`} />)
    expect(slot(out, "attachment-preview-meta")?.textContent).toBe("2048 byte")
  })

  test("an image shows its thumbnail, hidden from screen readers", () => {
    const out = dom(<AttachmentPreview name="photo.jpg" type="image/jpeg" src="/photo.jpg" />)
    const image = out.querySelector("img")!
    expect(image.getAttribute("alt")).toBe("")
    expect(image.getAttribute("src")).toBe("/photo.jpg")
    expect(slot(out, "attachment-preview-thumbnail")!.querySelector("svg")).toBeNull()
  })

  test("while uploading, a named progress bar takes the place of the size", () => {
    const out = dom(<AttachmentPreview name="photo.jpg" fileSize={1000} progress={40} />)
    expect(slot(out, "attachment-preview")?.hasAttribute("data-uploading")).toBe(true)
    expect(slot(out, "attachment-preview-meta")).toBeNull()
    const bar = out.querySelector('[role="progressbar"]')!
    expect(bar.getAttribute("aria-label")).toBe("Uploading photo.jpg")
    expect(bar.getAttribute("aria-valuenow")).toBe("40")
    const unknown = dom(<AttachmentPreview name="photo.jpg" progress={null} />)
    expect(unknown.querySelector('[role="progressbar"]')?.getAttribute("data-state")).toBe("indeterminate")
  })

  test("a failed upload says why in words, and the remove button is described by it", () => {
    const out = dom(<AttachmentPreview name="clip.mov" error="File is larger than 25 MB" progress={100} onRemove={() => {}} />)
    const root = slot(out, "attachment-preview")!
    expect(root.hasAttribute("data-invalid")).toBe(true)
    expect(root.hasAttribute("data-uploading")).toBe(false)
    const error = slot(out, "attachment-preview-error")!
    expect(error.textContent).toBe("File is larger than 25 MB")
    expect(out.querySelector('[role="progressbar"]')).toBeNull()
    const remove = out.querySelector("button")!
    expect(remove.getAttribute("aria-describedby")).toBe(error.id)
  })

  test("the remove button is named with the file and can be translated", () => {
    const out = dom(<AttachmentPreview name="brief.pdf" onRemove={() => {}} labels={{ remove: "Gỡ {name}" }} />)
    expect(out.querySelector("button")?.getAttribute("aria-label")).toBe("Gỡ brief.pdf")
    expect(out.querySelector("button")?.getAttribute("type")).toBe("button")
    expect(dom(<AttachmentPreview name="brief.pdf" />).querySelector("button")).toBeNull()
  })

  test("with href the name is a link that covers the tile", () => {
    const out = dom(<AttachmentPreview name="invoice.pdf" href="/files/invoice.pdf" />)
    const link = out.querySelector("a")!
    expect(link.getAttribute("href")).toBe("/files/invoice.pdf")
    expect(link.textContent).toBe("invoice.pdf")
    expect(link.className).toContain("after:absolute")
    expect(link.className).toContain("focus-visible:focus-ring")
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const out = dom(<AttachmentPreview name="photo.jpg" src="/photo.jpg" fileSize={1000} />)
    const failed = dom(<AttachmentPreview name="photo.jpg" error="Too big" />)
    const slots: Record<string, [ParentNode, string]> = {
      root: [out, "attachment-preview"],
      thumbnail: [out, "attachment-preview-thumbnail"],
      image: [out, "attachment-preview-image"],
      body: [out, "attachment-preview-body"],
      name: [out, "attachment-preview-name"],
      meta: [out, "attachment-preview-meta"],
      error: [failed, "attachment-preview-error"],
    }
    for (const binding of bindingsFor(attachmentSpec, {})) {
      const [tree, name] = slots[binding.part]
      expect(slot(tree, name)?.classList.contains(binding.className), `${binding.scope} ${binding.part}.${binding.property} = ${binding.className}`).toBe(true)
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('data-slot="attachment-preview"')
      expect(out).not.toContain("undefined")
    })
  }
})
