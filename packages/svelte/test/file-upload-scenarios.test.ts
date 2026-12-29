import { afterEach, describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import type { FileUploadItem } from "@/registry/werewolf/svelte/ui/file-upload"
import data from "../../../apps/docs/test/file-upload-scenarios.json"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { mountSvelte, sv, ui } from "./helpers/parity"
import { mountScenarios } from "./helpers/scenarios"

afterEach(() => {
  document.body.innerHTML = ""
})

const imports = [
  ui("file-upload", "FileUpload"),
  'import { fileUploadProps, handleFileUploadChange } from "../../../../apps/docs/test/helpers/file-upload-app"',
]
const markup = `
<form onsubmit={(event) => event.preventDefault()}>
  {#if held.mounted !== false}
    <FileUpload
      {...(() => { const { value: _value, ...passed } = fileUploadProps(held, initial); return passed })()}
      bind:value={() => ("value" in initial ? (held.value ?? undefined) : held.ownValue), (next) => { if (!("value" in initial)) held.ownValue = next }}
      onValueChange={(items) => handleFileUploadChange(app, items)}
      onFilesAdd={(items) => app.change("filesAdd", items.map((item) => item.name))}
      onRemove={(item) => app.change("remove", item.id)}
      onRetry={held.onRetry ? (item) => app.change("retry", item.id) : undefined}
    />
  {/if}
  <button type="button" id="next">Next</button>
</form>
`

scenarioTests(data as unknown as ScenarioData, ({ props = {} }) => mountScenarios(imports, markup, props))

const file = (name: string, size: number, type = "") => {
  const f = new File(["x"], name, { type })
  Object.defineProperty(f, "size", { value: size })
  return f
}

const pick = (input: HTMLInputElement, files: File[]) => {
  Object.defineProperty(input, "files", { value: files, configurable: true })
  input.dispatchEvent(new Event("change", { bubbles: true }))
  flushSync()
}

const drag = (target: Element, type: string, files: File[] = [], types: string[] = ["Files"]) => {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, "dataTransfer", { value: { types, files, dropEffect: "none" } })
  target.dispatchEvent(event)
  flushSync()
  return event
}

describe("FileUpload Svelte DOM interactions", () => {
  test("[file-upload.drag] DataTransfer dragenter/dragleave crosses child elements without flicker", async () => {
    const { host, destroy } = await mountSvelte(sv(ui("file-upload", "FileUpload"), `<FileUpload multiple hint="PNG or PDF" />`))
    const zone = host.querySelector('[data-slot="file-upload-dropzone"]')!
    const label = host.querySelector('[data-slot="file-upload-label"]')!
    const browse = host.querySelector('[data-slot="file-upload-browse"]')!
    const hint = host.querySelector('[data-slot="file-upload-hint"]')!

    drag(zone, "dragenter")
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    drag(label, "dragenter")
    drag(zone, "dragleave")
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    drag(browse, "dragenter")
    drag(label, "dragleave")
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    drag(hint, "dragenter")
    drag(browse, "dragleave")
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    drag(zone, "dragenter", [], ["text/plain"])
    drag(hint, "dragleave")
    expect(zone.hasAttribute("data-dragging")).toBe(false)
    destroy()
  })

  test("[file-upload.drag] input value resets after selection so re-selecting the same file works", async () => {
    const added: string[][] = []
    const { host, destroy } = await mountSvelte(
      sv(ui("file-upload", "FileUpload"), `<FileUpload onFilesAdd={(items) => p.added.push(items.map((i) => i.name))} />`, `let p = $props()`),
      { added },
    )
    const input = host.querySelector<HTMLInputElement>('input[type="file"]')!
    const same = file("report.pdf", 100, "application/pdf")
    let rawValue = "C:\\fakepath\\report.pdf"
    Object.defineProperty(input, "value", {
      configurable: true,
      get: () => rawValue,
      set: (next: string) => {
        rawValue = next
      },
    })

    pick(input, [same])
    expect(rawValue).toBe("")
    expect(added).toEqual([["report.pdf"]])

    host.querySelector<HTMLButtonElement>('[data-slot="file-upload-remove"]')!.click()
    flushSync()
    rawValue = "C:\\fakepath\\report.pdf"
    pick(input, [same])
    expect(rawValue).toBe("")
    expect(added).toEqual([["report.pdf"], ["report.pdf"]])
    destroy()
  })

  test("[file-upload.reject] [file-upload.wildcard] [file-upload.size] [file-upload.feedback] validation error states for accept, maxSize, and maxFiles", async () => {
    const added: FileUploadItem[][] = []
    const { host, destroy } = await mountSvelte(
      sv(ui("file-upload", "FileUpload"), `<FileUpload multiple accept="image/*,.pdf" maxSize={1000} maxFiles={2} onFilesAdd={(items) => p.added.push(items)} />`, `let p = $props()`),
      { added },
    )
    const zone = host.querySelector('[data-slot="file-upload-dropzone"]')!

    drag(zone, "drop", [file("photo.png", 500, "image/png"), file("huge.pdf", 2500, "application/pdf"), file("notes.txt", 50, "text/plain")])
    expect(added).toEqual([[expect.objectContaining({ name: "photo.png" })]])
    expect([...host.querySelectorAll('[data-slot="file-upload-item"]')].map((el) => el.getAttribute("data-status"))).toEqual(["idle", "error"])
    expect(host.querySelector('[data-slot="file-upload-item-error"]')!.textContent!.trim()).toBe("Larger than 1.0 KB")
    expect(host.querySelector('[data-slot="file-upload-error"]')!.getAttribute("role")).toBe("alert")
    expect(host.querySelector('[data-slot="file-upload-error"]')!.textContent!.trim()).toBe("You can add up to 2 files")
    expect(host.querySelector('[data-slot="file-upload-status"]')!.textContent).toBe("huge.pdf, Larger than 1.0 KB")

    host.querySelectorAll<HTMLButtonElement>('[data-slot="file-upload-remove"]')[1]!.click()
    flushSync()
    expect(host.querySelector('[data-slot="file-upload-error"]')).toBeNull()
    drag(zone, "drop", [file("notes.txt", 50, "text/plain")])
    expect(host.querySelectorAll('[data-slot="file-upload-item"]')[1]!.getAttribute("data-invalid")).toBe("true")
    expect(host.querySelector('[data-slot="file-upload-item-error"]')!.textContent!.trim()).toBe("Not an accepted file type")
    expect(host.querySelector('[data-slot="file-upload-status"]')!.textContent).toBe("notes.txt, Not an accepted file type")
    destroy()
  })

  test("[file-upload.disabled] disabling mid-drag clears data-dragging and ignores drop", async () => {
    let setDisabled!: (next: boolean) => void
    const { host, destroy } = await mountSvelte(
      sv(
        ui("file-upload", "FileUpload"),
        `<FileUpload multiple {disabled} />`,
        `let { connect }: { connect: (fn: (next: boolean) => void) => void } = $props()
        let disabled = $state(false)
        // svelte-ignore state_referenced_locally
        connect((next) => { disabled = next })`,
      ),
      { connect: (fn: (next: boolean) => void) => { setDisabled = fn } },
    )
    const zone = host.querySelector('[data-slot="file-upload-dropzone"]')!
    drag(zone, "dragenter")
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    setDisabled(true)
    flushSync()
    expect(zone.hasAttribute("data-dragging")).toBe(false)
    expect(host.querySelector('[data-slot="file-upload"]')!.hasAttribute("data-dragging")).toBe(false)

    drag(zone, "drop", [file("a.png", 10, "image/png")])
    expect(host.querySelectorAll('[data-slot="file-upload-item"]')).toHaveLength(0)
    destroy()
  })
})
