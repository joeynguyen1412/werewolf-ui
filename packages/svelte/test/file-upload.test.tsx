import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { FileUpload as RFileUpload, type FileUploadItem } from "@/registry/werewolf/ui/file-upload"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const noop = () => {}
const items: FileUploadItem[] = [
  { id: "1", name: "report.pdf", type: "application/pdf", size: 120_000, status: "done" },
  { id: "2", name: "photo.png", type: "image/png", size: 2_400_000, src: "/photo.png", status: "uploading", progress: 40 },
  { id: "3", name: "big.zip", status: "error", error: "Too large" },
  { id: "4", name: "bad.exe", status: "error", error: "Not allowed", rejected: true },
  { id: "5", name: "notes.txt", type: "text/plain", size: 512 },
]
const field = (attrs: string) => sv(ui("file-upload", "FileUpload"), `<FileUpload ${attrs} />`, `let p = $props()`)

describe("FileUpload", () => {
  for (const size of ["sm", "md", "lg"] as const)
    test(`empty, ${size}, hint`, async () => {
      await expectParity(
        <RFileUpload size={size} hint="PNG or PDF, up to 5 MB" accept="image/*,.pdf" name="files" />,
        field(`size="${size}" hint="PNG or PDF, up to 5 MB" accept="image/*,.pdf" name="files"`),
      )
    })

  test("files in every state, retry, invalid with an error", async () => {
    await expectParity(
      <RFileUpload defaultValue={items} onRetry={noop} invalid error="Add one PDF" multiple labels={{ browse: "Chọn tệp" }} />,
      field(`defaultValue={p.items} onRetry={() => {}} invalid error="Add one PDF" multiple labels={{ browse: "Chọn tệp" }}`),
      { props: { items } },
    )
  })

  test("disabled, with a prompt without the browse mark", async () => {
    await expectParity(
      <RFileUpload disabled defaultValue={items.slice(0, 1)} labels={{ prompt: "Kéo tệp vào đây" }} />,
      field(`disabled defaultValue={p.items} labels={{ prompt: "Kéo tệp vào đây" }}`),
      { props: { items: items.slice(0, 1) } },
    )
  })

  test("picking files: accepted, turned down, too many, remove", async () => {
    const added: FileUploadItem[][] = []
    const removed: FileUploadItem[] = []
    const { host, destroy } = await mountSvelte(field(`multiple accept=".pdf" maxSize={1000} maxFiles={2} onFilesAdd={(i) => p.added.push(i)} onRemove={(i) => p.removed.push(i)}`), { added, removed })
    const input = host.querySelector<HTMLInputElement>('input[type="file"]')!
    Object.defineProperty(input, "files", { value: [new File(["a"], "a.pdf", { type: "application/pdf" }), new File(["b"], "b.png", { type: "image/png" }), new File(["c"], "c.pdf")], configurable: true })
    input.dispatchEvent(new Event("change", { bubbles: true }))
    flushSync()
    expect(added[0]).toMatchObject([{ name: "a.pdf" }])
    expect([...host.querySelectorAll('[data-slot="file-upload-item"]')].map((li) => li.getAttribute("data-status"))).toEqual(["idle", "error"])
    expect(host.querySelector('[data-slot="file-upload-error"]')!.textContent!.trim()).toBe("You can add up to 2 files")
    expect(host.querySelector('[data-slot="file-upload-status"]')!.textContent).toBe("b.png, Not an accepted file type")
    host.querySelectorAll<HTMLButtonElement>('[data-slot="file-upload-remove"]')[1].click()
    flushSync()
    expect(removed[0]).toMatchObject({ name: "b.png" })
    expect(host.querySelectorAll('[data-slot="file-upload-item"]')).toHaveLength(1)
    expect(host.querySelector('[data-slot="file-upload-error"]')).toBeNull()
    expect(document.activeElement).toBe(input)
    destroy()
  })
})
