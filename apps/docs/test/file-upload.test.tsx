// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/file-upload.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { FileUpload, fileMatchesAccept, type FileUploadItem } from "@/registry/werewolf/ui/file-upload"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}
const slot = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`)
const slots = (root: ParentNode, name: string) => [...root.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`)]
const file = (name: string, size: number, type = "") => {
  const f = new File(["x"], name, { type })
  Object.defineProperty(f, "size", { value: size })
  return f
}
const pick = (input: HTMLInputElement, files: File[]) => {
  Object.defineProperty(input, "files", { value: files, configurable: true })
  input.dispatchEvent(new Event("change", { bubbles: true }))
}
const drag = (target: Element, type: string, files: File[] = []) => {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, "dataTransfer", { value: { types: ["Files"], files, dropEffect: "none" } })
  target.dispatchEvent(event)
  return event
}
const sample: FileUploadItem[] = [
  { id: "a", name: "brief.pdf", type: "application/pdf", size: 482000, status: "done" },
  { id: "b", name: "photo.jpg", type: "image/jpeg", size: 2400000, status: "uploading", progress: 64 },
  { id: "c", name: "clip.mov", type: "video/quicktime", size: 18000000, status: "error", error: "The connection dropped" },
]

describe("FileUpload markup", () => {
  test("the dropzone is a label around a real file input with accept and multiple", () => {
    const out = dom(<FileUpload accept="image/*" multiple name="photos" inputId="photos" hint="Up to 5 MB" />)
    const zone = slot(out, "file-upload-dropzone")!
    const label = slot(out, "file-upload-label")!
    expect(label.tagName).toBe("LABEL")
    expect(zone.contains(label)).toBe(true)
    const input = label.querySelector("input")!
    expect(input.type).toBe("file")
    expect(input.getAttribute("accept")).toBe("image/*")
    expect(input.multiple).toBe(true)
    expect(input.name).toBe("photos")
    expect(input.id).toBe("photos")
    expect(input.getAttribute("aria-describedby")).toBe(slot(out, "file-upload-hint")!.id)
    expect(label.textContent).toBe("Drop files here or Browse files")
    // The hint describes the input, so it sits outside the label and is not read twice.
    expect(label.contains(slot(out, "file-upload-hint"))).toBe(false)
    expect(zone.contains(slot(out, "file-upload-hint"))).toBe(true)
    expect(slot(out, "file-upload-icon")!.getAttribute("aria-hidden")).toBe("true")
  })

  test("invalid marks the input and describes it with the error", () => {
    const out = dom(<FileUpload invalid error="Add at least one file" />)
    const input = out.querySelector("input")!
    expect(input.getAttribute("aria-invalid")).toBe("true")
    const error = slot(out, "file-upload-error")!
    expect(error.textContent).toBe("Add at least one file")
    expect(input.getAttribute("aria-describedby")).toBe(error.id)
    expect(slot(out, "file-upload-dropzone")!.hasAttribute("data-invalid")).toBe(true)
  })

  test("disabled turns off the input and the buttons", () => {
    const out = dom(<FileUpload disabled defaultValue={sample} onRetry={() => {}} />)
    expect(out.querySelector("input")!.disabled).toBe(true)
    expect(slot(out, "file-upload")!.hasAttribute("data-disabled")).toBe(true)
    expect([...out.querySelectorAll("button")].every((button) => button.disabled)).toBe(true)
  })

  test.each(["sm", "md", "lg"] as const)("size %s is set on the root", (size) => {
    expect(slot(dom(<FileUpload size={size} />), "file-upload")!.dataset.size).toBe(size)
  })

  test("lists each file with its status: progress, uploaded mark or error with retry", () => {
    const out = dom(<FileUpload defaultValue={sample} onRetry={() => {}} />)
    const list = slot(out, "file-upload-list")!
    expect(list.tagName).toBe("UL")
    expect(list.getAttribute("aria-label")).toBe("Files")
    const rows = slots(out, "file-upload-item")
    expect(rows.map((row) => row.dataset.status)).toEqual(["done", "uploading", "error"])
    expect(slot(rows[0], "file-upload-done")!.textContent).toBe("Uploaded")
    expect(slot(rows[0], "file-upload-meta")!.textContent).toBe("482 KB")
    const bar = rows[1].querySelector('[role="progressbar"]')!
    expect(bar.getAttribute("aria-label")).toBe("Uploading photo.jpg")
    expect(bar.getAttribute("aria-valuenow")).toBe("64")
    expect(rows[2].hasAttribute("data-invalid")).toBe(true)
    const error = slot(rows[2], "file-upload-item-error")!
    expect(error.textContent).toBe("The connection dropped")
    const retry = slot(rows[2], "file-upload-retry")!
    expect(retry.getAttribute("aria-label")).toBe("Retry clip.mov")
    expect(retry.getAttribute("aria-describedby")).toBe(error.id)
    expect(slot(rows[0], "file-upload-retry")).toBeNull()
  })

  test("remove buttons are named with each file and can be translated", () => {
    const out = dom(<FileUpload defaultValue={sample} labels={{ remove: "Gỡ {name}" }} />)
    expect(slots(out, "file-upload-remove").map((b) => b.getAttribute("aria-label"))).toEqual(["Gỡ brief.pdf", "Gỡ photo.jpg", "Gỡ clip.mov"])
  })

  test("the prompt places the browse button at {browse}", () => {
    const out = dom(<FileUpload labels={{ prompt: "{browse} or drop them here", browse: "Pick" }} />)
    const prompt = slot(out, "file-upload-browse")!.parentElement!
    expect(prompt.firstElementChild).toBe(slot(out, "file-upload-browse"))
    expect(slot(out, "file-upload-label")!.textContent).toBe("Pick or drop them here")
  })

  test("the dropzone has the control border, a 16px icon at every size, and Button's disabled look", () => {
    for (const size of ["sm", "md", "lg"] as const) {
      const out = dom(<FileUpload size={size} disabled />)
      const zone = slot(out, "file-upload-dropzone")!
      expect(zone.className).toContain("border-border-control")
      expect(zone.className).not.toContain("border-border-strong")
      const svg = slot(out, "file-upload-icon")!.querySelector("svg")!
      expect(svg.getAttribute("width")).toBe("16")
      const browse = slot(out, "file-upload-browse")!
      expect(browse.hasAttribute("aria-disabled")).toBe(false)
      expect(browse.getAttribute("data-disabled")).toBe("true")
      expect(browse.className.split(" ")).toContain("bg-background-disabled")
      expect(browse.className.split(" ")).toContain("text-text-disabled")
      const enabled = slot(dom(<FileUpload size={size} />), "file-upload-browse")!
      expect(enabled.hasAttribute("data-disabled")).toBe(false)
      expect(enabled.className.split(" ")).not.toContain("bg-background-disabled")
    }
  })

  test("without onRetry there is no retry button", () => {
    expect(slot(dom(<FileUpload defaultValue={sample} />), "file-upload-retry")).toBeNull()
  })
})

describe("fileMatchesAccept", () => {
  test("reads extensions, wildcards and exact types", () => {
    expect(fileMatchesAccept({ name: "a.PNG", type: "image/png" }, "image/*")).toBe(true)
    expect(fileMatchesAccept({ name: "a.pdf", type: "application/pdf" }, "image/*,.pdf")).toBe(true)
    expect(fileMatchesAccept({ name: "a.doc", type: "" }, ".pdf,.doc")).toBe(true)
    expect(fileMatchesAccept({ name: "a.txt", type: "text/plain" }, "image/*,application/pdf")).toBe(false)
    expect(fileMatchesAccept({ name: "a.txt" }, undefined)).toBe(true)
  })
})

describe("FileUpload behavior", () => {
  let container: HTMLDivElement
  let root: Root
  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })
  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })
  const input = () => container.querySelector<HTMLInputElement>('input[type="file"]')!

  test("turned-down files are announced in a hidden status", async () => {
    await act(async () => root.render(<FileUpload multiple accept="image/*" maxSize={1000} />))
    const status = slot(container, "file-upload-status")!
    expect(status.getAttribute("role")).toBe("status")
    expect(status.className).toContain("sr-only")
    expect(status.textContent).toBe("")
    await act(async () => pick(input(), [file("a.png", 10, "image/png"), file("big.png", 5000, "image/png"), file("a.txt", 10, "text/plain")]))
    expect(status.textContent).toBe("big.png, Larger than 1.0 KB. a.txt, Not an accepted file type")
    await act(async () => pick(input(), [file("b.png", 10, "image/png")]))
    expect(status.textContent).toBe("")
  })

  test("the same turned-down file picked again is announced again", async () => {
    await act(async () => root.render(<FileUpload multiple accept="image/*" />))
    const status = slot(container, "file-upload-status")!
    const said = "a.txt, Not an accepted file type"
    await act(async () => pick(input(), [file("a.txt", 10, "text/plain")]))
    expect(status.textContent).toBe(said)
    await act(async () => pick(input(), [file("a.txt", 10, "text/plain")]))
    expect(status.textContent).toBe(`${said}\u00a0`)
    await act(async () => pick(input(), [file("a.txt", 10, "text/plain")]))
    expect(status.textContent).toBe(said)
  })

  test("Enter on the input opens the picker; a click on the hint does too", async () => {
    await act(async () => root.render(<FileUpload hint="PDF only" />))
    let clicks = 0
    input().click = () => {
      clicks++
    }
    const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })
    await act(async () => input().dispatchEvent(enter))
    expect(clicks).toBe(1)
    expect(enter.defaultPrevented).toBe(true)
    await act(async () => slot(container, "file-upload-hint")!.dispatchEvent(new MouseEvent("click", { bubbles: true })))
    expect(clicks).toBe(2)
  })

  test("uncontrolled: picked files are listed and accepted ones go to onFilesAdd", async () => {
    const added: string[] = []
    const changes: number[] = []
    await act(async () =>
      root.render(
        <FileUpload multiple accept="image/*" maxSize={1000} onFilesAdd={(items) => added.push(...items.map((i) => i.name))} onValueChange={(items) => changes.push(items.length)} />
      )
    )
    await act(async () => pick(input(), [file("a.png", 500, "image/png"), file("big.png", 5000, "image/png"), file("notes.txt", 10, "text/plain")]))
    const rows = slots(container, "file-upload-item")
    expect(rows.map((row) => slot(row, "file-upload-name")!.textContent)).toEqual(["a.png", "big.png", "notes.txt"])
    expect(added).toEqual(["a.png"])
    expect(changes).toEqual([3])
    expect(slot(rows[1], "file-upload-item-error")!.textContent).toBe("Larger than 1.0 KB")
    expect(slot(rows[2], "file-upload-item-error")!.textContent).toBe("Not an accepted file type")
  })

  test("turned-down files have no retry button, even with onRetry", async () => {
    await act(async () => root.render(<FileUpload maxSize={10} onRetry={() => {}} />))
    await act(async () => pick(input(), [file("big.bin", 50)]))
    expect(slot(container, "file-upload-retry")).toBeNull()
    expect(slot(container, "file-upload-remove")).not.toBeNull()
  })

  test("without multiple a new file takes the place of the old one", async () => {
    await act(async () => root.render(<FileUpload />))
    await act(async () => pick(input(), [file("one.txt", 1)]))
    await act(async () => pick(input(), [file("two.txt", 1), file("three.txt", 1)]))
    expect(slots(container, "file-upload-name").map((n) => n.textContent)).toEqual(["two.txt"])
  })

  test("maxFiles keeps the list short and says so in an alert", async () => {
    await act(async () => root.render(<FileUpload multiple maxFiles={2} />))
    await act(async () => pick(input(), [file("1.txt", 1), file("2.txt", 1), file("3.txt", 1)]))
    expect(slots(container, "file-upload-item")).toHaveLength(2)
    const notice = slot(container, "file-upload-error")!
    expect(notice.getAttribute("role")).toBe("alert")
    expect(notice.textContent).toBe("You can add up to 2 files")
  })

  test("drag and drop marks the dropzone and adds the dropped files", async () => {
    await act(async () => root.render(<FileUpload multiple />))
    const zone = slot(container, "file-upload-dropzone")!
    await act(async () => void drag(zone, "dragenter"))
    expect(zone.hasAttribute("data-dragging")).toBe(true)
    const over = drag(zone, "dragover")
    expect(over.defaultPrevented).toBe(true)
    await act(async () => void drag(zone, "drop", [file("dropped.pdf", 10, "application/pdf")]))
    expect(zone.hasAttribute("data-dragging")).toBe(false)
    expect(slot(container, "file-upload-name")!.textContent).toBe("dropped.pdf")
  })

  test("a disabled dropzone ignores drops", async () => {
    await act(async () => root.render(<FileUpload disabled />))
    const zone = slot(container, "file-upload-dropzone")!
    await act(async () => void drag(zone, "dragenter"))
    expect(zone.hasAttribute("data-dragging")).toBe(false)
    await act(async () => void drag(zone, "drop", [file("x.txt", 1)]))
    expect(slot(container, "file-upload-item")).toBeNull()
  })

  test("controlled: the list follows value, and remove and retry report the file", async () => {
    const removed: string[] = []
    const retried: string[] = []
    let latest: FileUploadItem[] = []
    await act(async () =>
      root.render(<FileUpload value={sample} onValueChange={(items) => (latest = items)} onRemove={(i) => removed.push(i.id)} onRetry={(i) => retried.push(i.id)} />)
    )
    await act(async () => slot(container, "file-upload-retry")!.click())
    expect(retried).toEqual(["c"])
    await act(async () => slots(container, "file-upload-remove")[0].click())
    expect(removed).toEqual(["a"])
    expect(latest.map((i) => i.id)).toEqual(["b", "c"])
    // Still controlled: the list does not change until value does.
    expect(slots(container, "file-upload-item")).toHaveLength(3)
    expect(document.activeElement).toBe(input())
  })
})

describe("FileUpload spec examples", () => {
  test.each(spec.examples.map((example) => [example.title, example.code] as const))("%s renders", (_title, code) => {
    const node = renderJsx(parseJsx(code), { components: scopeComponents, values: exampleHandlers })
    const out = dom(<>{node}</>)
    expect(slot(out, "file-upload-dropzone")).not.toBeNull()
  })
})
