import { afterEach, describe, expect, test } from "vitest"
import { h } from "vue"
import { mount } from "@vue/test-utils"

import { FileUpload, type FileUploadItem } from "@/registry/werewolf/vue/ui/file-upload"
import data from "../../../apps/docs/test/file-upload-scenarios.json"
import { fileUploadProps, handleFileUploadChange } from "../../../apps/docs/test/helpers/file-upload-app"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { mountVue } from "./helpers/scenarios"

afterEach(() => {
  document.body.innerHTML = ""
})

scenarioTests(data as unknown as ScenarioData, ({ props: initial = {} }) =>
  mountVue(
    (held, app) =>
      h("form", { onSubmit: (event: Event) => event.preventDefault() }, [
        held.mounted === false
          ? null
          : h(FileUpload, {
              ...fileUploadProps(held, initial),
              ...(held.onRetry ? { onRetry: (item: FileUploadItem) => app.change("retry", item.id) } : {}),
              "onUpdate:value": (items: FileUploadItem[]) => handleFileUploadChange(app, items),
              onFilesAdd: (items: FileUploadItem[]) => app.change("filesAdd", items.map((item) => item.name)),
              onRemove: (item: FileUploadItem) => app.change("remove", item.id),
            }),
        h("button", { type: "button", id: "next" }, "Next"),
      ]),
    initial,
  ),
)

const file = (name: string, size: number, type = "") => {
  const f = new File(["x"], name, { type })
  Object.defineProperty(f, "size", { value: size })
  return f
}

const pick = async (input: HTMLInputElement, files: File[]) => {
  Object.defineProperty(input, "files", { value: files, configurable: true })
  input.dispatchEvent(new Event("change", { bubbles: true }))
  await Promise.resolve()
}

const drag = async (target: Element, type: string, files: File[] = [], types: string[] = ["Files"]) => {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, "dataTransfer", { value: { types, files, dropEffect: "none" } })
  target.dispatchEvent(event)
  await Promise.resolve()
  return event
}

describe("FileUpload Vue DOM interactions", () => {
  test("[file-upload.drag] DataTransfer dragenter/dragleave crosses child elements without flicker", async () => {
    const wrapper = mount(FileUpload, { props: { multiple: true, hint: "PNG or PDF" }, attachTo: document.body })
    const zone = wrapper.find('[data-slot="file-upload-dropzone"]').element
    const label = wrapper.find('[data-slot="file-upload-label"]').element
    const browse = wrapper.find('[data-slot="file-upload-browse"]').element
    const hint = wrapper.find('[data-slot="file-upload-hint"]').element

    await drag(zone, "dragenter")
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    await drag(label, "dragenter")
    await drag(zone, "dragleave")
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    await drag(browse, "dragenter")
    await drag(label, "dragleave")
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    await drag(hint, "dragenter")
    await drag(browse, "dragleave")
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    await drag(zone, "dragenter", [], ["text/plain"])
    await drag(hint, "dragleave")
    expect(zone.hasAttribute("data-dragging")).toBe(false)
    wrapper.unmount()
  })

  test("[file-upload.drag] input value resets after selection so re-selecting the same file works", async () => {
    const wrapper = mount(FileUpload, { attachTo: document.body })
    const input = wrapper.find('input[type="file"]').element as HTMLInputElement
    const same = file("report.pdf", 100, "application/pdf")
    let rawValue = "C:\\fakepath\\report.pdf"
    Object.defineProperty(input, "value", {
      configurable: true,
      get: () => rawValue,
      set: (next: string) => {
        rawValue = next
      },
    })

    await pick(input, [same])
    expect(rawValue).toBe("")
    expect(wrapper.emitted("filesAdd")?.map((call) => (call[0] as FileUploadItem[]).map((i) => i.name))).toEqual([["report.pdf"]])

    await wrapper.find('[data-slot="file-upload-remove"]').trigger("click")
    rawValue = "C:\\fakepath\\report.pdf"
    await pick(input, [same])
    expect(rawValue).toBe("")
    expect(wrapper.emitted("filesAdd")?.map((call) => (call[0] as FileUploadItem[]).map((i) => i.name))).toEqual([["report.pdf"], ["report.pdf"]])
    wrapper.unmount()
  })

  test("[file-upload.reject] [file-upload.wildcard] [file-upload.size] [file-upload.feedback] validation error states for accept, maxSize, and maxFiles", async () => {
    const wrapper = mount(FileUpload, { props: { multiple: true, accept: "image/*,.pdf", maxSize: 1000, maxFiles: 2 }, attachTo: document.body })
    const zone = wrapper.find('[data-slot="file-upload-dropzone"]').element

    await drag(zone, "drop", [file("photo.png", 500, "image/png"), file("huge.pdf", 2500, "application/pdf"), file("notes.txt", 50, "text/plain")])
    expect(wrapper.emitted("filesAdd")?.[0][0]).toMatchObject([{ name: "photo.png" }])
    expect(wrapper.findAll('[data-slot="file-upload-item"]').map((el) => el.attributes("data-status"))).toEqual(["idle", "error"])
    expect(wrapper.find('[data-slot="file-upload-item-error"]').text()).toBe("Larger than 1.0 KB")
    expect(wrapper.find('[data-slot="file-upload-error"]').attributes("role")).toBe("alert")
    expect(wrapper.find('[data-slot="file-upload-error"]').text()).toBe("You can add up to 2 files")
    expect(wrapper.find('[data-slot="file-upload-status"]').text()).toBe("huge.pdf, Larger than 1.0 KB")

    await wrapper.findAll('[data-slot="file-upload-remove"]')[1]!.trigger("click")
    expect(wrapper.find('[data-slot="file-upload-error"]').exists()).toBe(false)
    await drag(zone, "drop", [file("notes.txt", 50, "text/plain")])
    expect(wrapper.findAll('[data-slot="file-upload-item"]')[1]!.attributes("data-invalid")).toBe("true")
    expect(wrapper.find('[data-slot="file-upload-item-error"]').text()).toBe("Not an accepted file type")
    expect(wrapper.find('[data-slot="file-upload-status"]').text()).toBe("notes.txt, Not an accepted file type")
    wrapper.unmount()
  })

  test("[file-upload.disabled] disabling mid-drag clears data-dragging and ignores drop", async () => {
    const wrapper = mount(FileUpload, { props: { multiple: true }, attachTo: document.body })
    const zone = wrapper.find('[data-slot="file-upload-dropzone"]').element
    await drag(zone, "dragenter")
    expect(zone.hasAttribute("data-dragging")).toBe(true)

    await wrapper.setProps({ disabled: true })
    expect(zone.hasAttribute("data-dragging")).toBe(false)
    expect(wrapper.find('[data-slot="file-upload"]').element.hasAttribute("data-dragging")).toBe(false)

    await drag(zone, "drop", [file("a.png", 10, "image/png")])
    expect(wrapper.findAll('[data-slot="file-upload-item"]')).toHaveLength(0)
    wrapper.unmount()
  })
})
