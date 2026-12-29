import { afterEach, describe, expect, test, vi } from "vitest"

import { FileUpload, type FileUploadItem } from "@/registry/werewolf/angular/ui/file-upload"
import data from "../../../apps/docs/test/file-upload-scenarios.json"
import { angularPlays } from "../../../apps/docs/test/helpers/angular-scenarios"
import { handleFileUploadChange } from "../../../apps/docs/test/helpers/file-upload-app"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { change, show } from "./helpers/act"
import { mountScenarios } from "./helpers/scenarios"

afterEach(() => {
  document.body.innerHTML = ""
})

const template = `<form (submit)="$event.preventDefault()">
  @if (held.mounted !== false) {
    @if (held.onRetry) {
      <ww-file-upload
        [value]="controlled.value ? (held.value ?? []) : (held.ownValue ?? held.defaultValue ?? [])"
        (valueChange)="onValue($event)"
        (filesAdd)="app.change('filesAdd', names($event))"
        (remove)="app.change('remove', $event.id)"
        (retry)="app.change('retry', $event.id)"
        [accept]="held.accept"
        [maxSize]="held.maxSize"
        [maxFiles]="held.maxFiles"
        [multiple]="held.multiple ?? false"
        [disabled]="held.disabled ?? false"
        [invalid]="held.invalid ?? false"
        [error]="held.error"
        [hint]="held.hint"
        [size]="held.size ?? 'md'"
        [name]="held.name"
        [inputId]="held.inputId"
        [labels]="held.labels"
      />
    } @else {
      <ww-file-upload
        [value]="controlled.value ? (held.value ?? []) : (held.ownValue ?? held.defaultValue ?? [])"
        (valueChange)="onValue($event)"
        (filesAdd)="app.change('filesAdd', names($event))"
        (remove)="app.change('remove', $event.id)"
        [accept]="held.accept"
        [maxSize]="held.maxSize"
        [maxFiles]="held.maxFiles"
        [multiple]="held.multiple ?? false"
        [disabled]="held.disabled ?? false"
        [invalid]="held.invalid ?? false"
        [error]="held.error"
        [hint]="held.hint"
        [size]="held.size ?? 'md'"
        [name]="held.name"
        [inputId]="held.inputId"
        [labels]="held.labels"
      />
    }
  }
  <button type="button" id="next">Next</button>
</form>`

const all = data as unknown as ScenarioData
scenarioTests({ ...all, scenarios: all.scenarios.filter(angularPlays) }, ({ props = {} }) => {
  const mounted = mountScenarios([FileUpload], template, props, {
    controlled: { value: "value" in props },
    names: (items: FileUploadItem[]) => items.map((item) => item.name),
    onValue(this: { held: Record<string, unknown> }, items: FileUploadItem[]) {
      if (!("value" in props)) this.held.ownValue = items
      handleFileUploadChange(mounted.app, items)
    },
  })
  return {
    ...mounted,
    destroy: () => {
      mounted.destroy()
      vi.advanceTimersByTime(10)
    },
  }
})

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

describe("FileUpload Angular DOM interactions", () => {
  test("[file-upload.drag] DataTransfer dragenter/dragleave crosses child elements without flicker", () => {
    const { host, draw, destroy } = show([FileUpload], `<ww-file-upload multiple hint="PNG or PDF" />`)
    const zone = host.querySelector('[data-slot="file-upload-dropzone"]')!
    const label = host.querySelector('[data-slot="file-upload-label"]')!
    const browse = host.querySelector('[data-slot="file-upload-browse"]')!
    const hint = host.querySelector('[data-slot="file-upload-hint"]')!

    drag(zone, "dragenter")
    draw()
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    drag(label, "dragenter")
    drag(zone, "dragleave")
    draw()
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    drag(browse, "dragenter")
    drag(label, "dragleave")
    draw()
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    drag(hint, "dragenter")
    drag(browse, "dragleave")
    draw()
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    drag(zone, "dragenter", [], ["text/plain"])
    drag(hint, "dragleave")
    draw()
    expect(zone.hasAttribute("data-dragging")).toBe(false)
    destroy()
  })

  test("[file-upload.drag] input value resets after selection so re-selecting the same file works", () => {
    const added: string[][] = []
    const { host, draw, destroy } = show([FileUpload], `<ww-file-upload (filesAdd)="onAdd($event)" />`, {
      onAdd: (items: FileUploadItem[]) => added.push(items.map((i) => i.name)),
    })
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
    draw()
    expect(rawValue).toBe("")
    expect(added).toEqual([["report.pdf"]])

    host.querySelector<HTMLButtonElement>('[data-slot="file-upload-remove"]')!.click()
    draw()
    rawValue = "C:\\fakepath\\report.pdf"
    pick(input, [same])
    draw()
    expect(rawValue).toBe("")
    expect(added).toEqual([["report.pdf"], ["report.pdf"]])
    destroy()
  })

  test("[file-upload.reject] [file-upload.wildcard] [file-upload.size] [file-upload.feedback] validation error states for accept, maxSize, and maxFiles", () => {
    const added: FileUploadItem[][] = []
    const { host, draw, destroy } = show(
      [FileUpload],
      `<ww-file-upload multiple accept="image/*,.pdf" [maxSize]="1000" [maxFiles]="2" (filesAdd)="onAdd($event)" />`,
      { onAdd: (items: FileUploadItem[]) => added.push(items) },
    )
    const zone = host.querySelector('[data-slot="file-upload-dropzone"]')!

    drag(zone, "drop", [file("photo.png", 500, "image/png"), file("huge.pdf", 2500, "application/pdf"), file("notes.txt", 50, "text/plain")])
    draw()
    expect(added).toEqual([[expect.objectContaining({ name: "photo.png" })]])
    expect([...host.querySelectorAll('[data-slot="file-upload-item"]')].map((el) => el.getAttribute("data-status"))).toEqual(["idle", "error"])
    expect(host.querySelector('[data-slot="file-upload-item-error"]')!.textContent!.trim()).toBe("Larger than 1.0 KB")
    expect(host.querySelector('[data-slot="file-upload-error"]')!.getAttribute("role")).toBe("alert")
    expect(host.querySelector('[data-slot="file-upload-error"]')!.textContent!.trim()).toBe("You can add up to 2 files")
    expect(host.querySelector('[data-slot="file-upload-status"]')!.textContent).toBe("huge.pdf, Larger than 1.0 KB")

    host.querySelectorAll<HTMLButtonElement>('[data-slot="file-upload-remove"]')[1]!.click()
    draw()
    expect(host.querySelector('[data-slot="file-upload-error"]')).toBeNull()
    drag(zone, "drop", [file("notes.txt", 50, "text/plain")])
    draw()
    expect(host.querySelectorAll('[data-slot="file-upload-item"]')[1]!.getAttribute("data-invalid")).toBe("true")
    expect(host.querySelector('[data-slot="file-upload-item-error"]')!.textContent!.trim()).toBe("Not an accepted file type")
    expect(host.querySelector('[data-slot="file-upload-status"]')!.textContent).toBe("notes.txt, Not an accepted file type")
    destroy()
  })

  test("[file-upload.disabled] disabling mid-drag clears data-dragging and ignores drop", () => {
    const { host, fixture, draw, destroy } = show([FileUpload], `<ww-file-upload multiple [disabled]="disabled" />`, { disabled: false })
    const zone = host.querySelector('[data-slot="file-upload-dropzone"]')!
    drag(zone, "dragenter")
    draw()
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    change(fixture, { disabled: true })
    expect(zone.hasAttribute("data-dragging")).toBe(false)
    expect(host.querySelector('[data-slot="file-upload"]')!.hasAttribute("data-dragging")).toBe(false)

    drag(zone, "drop", [file("a.png", 10, "image/png")])
    draw()
    expect(host.querySelectorAll('[data-slot="file-upload-item"]')).toHaveLength(0)
    destroy()
  })
})
