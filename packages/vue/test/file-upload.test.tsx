import { describe, expect, test } from "vitest"
import { mount } from "@vue/test-utils"

import { FileUpload as RFileUpload, type FileUploadItem } from "@/registry/werewolf/ui/file-upload"
import { FileUpload as VFileUpload } from "@/registry/werewolf/vue/ui/file-upload"
import { expectParity } from "./helpers/parity"

const noop = () => {}
const items: FileUploadItem[] = [
  { id: "1", name: "report.pdf", type: "application/pdf", size: 120_000, status: "done" },
  { id: "2", name: "photo.png", type: "image/png", size: 2_400_000, src: "/photo.png", status: "uploading", progress: 40 },
  { id: "3", name: "big.zip", status: "error", error: "Too large" },
  { id: "4", name: "bad.exe", status: "error", error: "Not allowed", rejected: true },
  { id: "5", name: "notes.txt", type: "text/plain", size: 512 },
]

describe("FileUpload", () => {
  for (const size of ["sm", "md", "lg"] as const)
    test(`empty, ${size}, hint`, async () => {
      await expectParity(<RFileUpload size={size} hint="PNG or PDF, up to 5 MB" accept="image/*,.pdf" name="files" />, VFileUpload, { size, hint: "PNG or PDF, up to 5 MB", accept: "image/*,.pdf", name: "files" })
    })

  test("files in every state, retry, invalid with an error", async () => {
    await expectParity(
      <RFileUpload defaultValue={items} onRetry={noop} invalid error="Add one PDF" multiple labels={{ browse: "Chọn tệp" }} />,
      VFileUpload,
      { defaultValue: items, onRetry: noop, invalid: true, error: "Add one PDF", multiple: true, labels: { browse: "Chọn tệp" } },
    )
  })

  test("disabled, with a prompt without the browse mark", async () => {
    await expectParity(<RFileUpload disabled defaultValue={items.slice(0, 1)} labels={{ prompt: "Kéo tệp vào đây" }} />, VFileUpload, { disabled: true, defaultValue: items.slice(0, 1), labels: { prompt: "Kéo tệp vào đây" } })
  })

  test("picking files: accepted, turned down, too many, remove", async () => {
    const wrapper = mount(VFileUpload, { props: { multiple: true, accept: ".pdf", maxSize: 1000, maxFiles: 2 }, attachTo: document.body })
    const input = wrapper.find('input[type="file"]')
    const pick = async (files: File[]) => {
      Object.defineProperty(input.element, "files", { value: files, configurable: true })
      await input.trigger("change")
    }
    await pick([new File(["a"], "a.pdf", { type: "application/pdf" }), new File(["b"], "b.png", { type: "image/png" }), new File(["c"], "c.pdf")])
    expect(wrapper.emitted("filesAdd")?.[0][0]).toMatchObject([{ name: "a.pdf" }])
    expect(wrapper.findAll('[data-slot="file-upload-item"]').map((li) => li.attributes("data-status"))).toEqual(["idle", "error"])
    expect(wrapper.find('[data-slot="file-upload-error"]').text()).toBe("You can add up to 2 files")
    expect(wrapper.find('[data-slot="file-upload-status"]').text()).toBe("b.png, Not an accepted file type")
    await wrapper.findAll('[data-slot="file-upload-remove"]')[1].trigger("click")
    expect(wrapper.emitted("remove")?.[0][0]).toMatchObject({ name: "b.png" })
    expect(wrapper.findAll('[data-slot="file-upload-item"]')).toHaveLength(1)
    expect(wrapper.find('[data-slot="file-upload-error"]').exists()).toBe(false)
    expect(document.activeElement).toBe(input.element)
    wrapper.unmount()
  })
})
