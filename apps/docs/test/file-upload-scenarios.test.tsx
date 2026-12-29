// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import { FileUpload, type FileUploadItem } from "@/registry/werewolf/ui/file-upload"
import data from "./file-upload-scenarios.json"
import { fileUploadProps, handleFileUploadChange } from "./helpers/file-upload-app"
import { mountReact } from "./helpers/mount-react"
import { scenarioTests, type ScenarioData } from "./helpers/scenarios"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

afterEach(() => {
  document.body.innerHTML = ""
})

scenarioTests(data as unknown as ScenarioData, ({ props: initial = {} }) =>
  mountReact<Record<string, unknown>>(
    (held, app) => (
      <form onSubmit={(event) => event.preventDefault()}>
        {held.mounted !== false && (
          <FileUpload
            {...fileUploadProps(held, initial)}
            onValueChange={(items) => handleFileUploadChange(app, items)}
            onFilesAdd={(items) => app.change("filesAdd", items.map((item) => item.name))}
            onRemove={(item) => app.change("remove", item.id)}
            onRetry={held.onRetry ? (item) => app.change("retry", item.id) : undefined}
          />
        )}
        <button type="button" id="next">
          Next
        </button>
      </form>
    ),
    initial,
  ),
)

const file = (name: string, size: number, type = "") => {
  const f = new File(["x"], name, { type })
  Object.defineProperty(f, "size", { value: size })
  return f
}

const pick = (input: HTMLInputElement, files: File[]) => {
  Object.defineProperty(input, "files", { value: files, configurable: true })
  input.dispatchEvent(new Event("change", { bubbles: true }))
}

const drag = (target: Element, type: string, files: File[] = [], types: string[] = ["Files"]) => {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, "dataTransfer", { value: { types, files, dropEffect: "none" } })
  target.dispatchEvent(event)
  return event
}

describe("FileUpload React DOM interactions", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.body.appendChild(document.createElement("div"))
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  const slot = (name: string) => container.querySelector<HTMLElement>(`[data-slot="${name}"]`)
  const slots = (name: string) => [...container.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`)]
  const input = () => container.querySelector<HTMLInputElement>('input[type="file"]')!

  test("[file-upload.drag] DataTransfer dragenter/dragleave crosses child elements without flicker", async () => {
    await act(async () => root.render(<FileUpload multiple hint="PNG or PDF" />))
    const zone = slot("file-upload-dropzone")!
    const label = slot("file-upload-label")!
    const browse = slot("file-upload-browse")!
    const hint = slot("file-upload-hint")!

    await act(async () => void drag(zone, "dragenter"))
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    // Entering a child fires dragenter on child then dragleave on parent; data-dragging must stay true.
    await act(async () => {
      drag(label, "dragenter")
      drag(zone, "dragleave")
    })
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    await act(async () => {
      drag(browse, "dragenter")
      drag(label, "dragleave")
    })
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    await act(async () => {
      drag(hint, "dragenter")
      drag(browse, "dragleave")
    })
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    // Non-file drags are ignored.
    await act(async () => void drag(zone, "dragenter", [], ["text/plain"]))
    await act(async () => void drag(hint, "dragleave"))
    expect(zone.hasAttribute("data-dragging")).toBe(false)
  })

  test("[file-upload.drag] input value resets after selection so re-selecting the same file works", async () => {
    const added: string[][] = []
    await act(async () => root.render(<FileUpload onFilesAdd={(items) => added.push(items.map((i) => i.name))} />))
    const same = file("report.pdf", 100, "application/pdf")
    let rawValue = "C:\\fakepath\\report.pdf"
    Object.defineProperty(input(), "value", {
      configurable: true,
      get: () => rawValue,
      set: (next: string) => {
        rawValue = next
      },
    })

    await act(async () => pick(input(), [same]))
    expect(rawValue).toBe("")
    expect(added).toEqual([["report.pdf"]])

    await act(async () => slot("file-upload-remove")!.click())
    expect(slots("file-upload-item")).toHaveLength(0)

    rawValue = "C:\\fakepath\\report.pdf"
    await act(async () => pick(input(), [same]))
    expect(rawValue).toBe("")
    expect(added).toEqual([["report.pdf"], ["report.pdf"]])
  })

  test("[file-upload.reject] [file-upload.wildcard] [file-upload.size] [file-upload.feedback] validation error states for accept, maxSize, and maxFiles", async () => {
    const added: FileUploadItem[][] = []
    await act(async () =>
      root.render(<FileUpload multiple accept="image/*,.pdf" maxSize={1000} maxFiles={2} onFilesAdd={(items) => added.push(items)} />),
    )
    const zone = slot("file-upload-dropzone")!

    await act(async () =>
      void drag(zone, "drop", [
        file("photo.png", 500, "image/png"),
        file("huge.pdf", 2500, "application/pdf"),
        file("notes.txt", 50, "text/plain"),
      ]),
    )
    // Only the first 2 fit within maxFiles=2, and the 3rd triggers the maxFiles alert.
    expect(added).toEqual([[expect.objectContaining({ name: "photo.png" })]])
    expect(slots("file-upload-item")).toHaveLength(2)
    expect(slots("file-upload-item").map((el) => el.dataset.status)).toEqual(["idle", "error"])
    expect(slot("file-upload-item-error")!.textContent).toBe("Larger than 1.0 KB")
    expect(slot("file-upload-error")!.getAttribute("role")).toBe("alert")
    expect(slot("file-upload-error")!.textContent).toBe("You can add up to 2 files")
    expect(slot("file-upload-status")!.textContent).toBe("huge.pdf, Larger than 1.0 KB")

    await act(async () => slots("file-upload-remove")[1]!.click())
    expect(slot("file-upload-error")).toBeNull()
    await act(async () => void drag(zone, "drop", [file("notes.txt", 50, "text/plain")]))
    expect(slots("file-upload-item")[1]!.dataset.invalid).toBe("true")
    expect(slots("file-upload-item-error")[0]!.textContent).toBe("Not an accepted file type")
    expect(slot("file-upload-status")!.textContent).toBe("notes.txt, Not an accepted file type")
  })

  test("[file-upload.disabled] disabling mid-drag clears data-dragging and ignores drop", async () => {
    await act(async () => root.render(<FileUpload multiple />))
    const zone = slot("file-upload-dropzone")!
    await act(async () => void drag(zone, "dragenter"))
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    await act(async () => root.render(<FileUpload multiple disabled />))
    expect(zone.hasAttribute("data-dragging")).toBe(false)
    expect(slot("file-upload")!.hasAttribute("data-dragging")).toBe(false)

    await act(async () => void drag(zone, "drop", [file("a.png", 10, "image/png")]))
    expect(slots("file-upload-item")).toHaveLength(0)
  })
})
