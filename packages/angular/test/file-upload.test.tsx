import { describe, expect, test } from "vitest"

import { FileUpload as RFileUpload, type FileUploadItem } from "@/registry/werewolf/ui/file-upload"
import { sameAsReact } from "./helpers/from-react"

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
      await sameAsReact(<RFileUpload size={size} hint="PNG or PDF, up to 5 MB" accept="image/*,.pdf" name="files" />)
    })

  test("files in every state, retry, invalid with an error", async () => {
    await sameAsReact(<RFileUpload defaultValue={items} onRetry={noop} invalid error="Add one PDF" multiple labels={{ browse: "Chọn tệp" }} />)
  })

  test("disabled, with a prompt without the browse mark", async () => {
    await sameAsReact(<RFileUpload disabled defaultValue={items.slice(0, 1)} labels={{ prompt: "Kéo tệp vào đây" }} />)
  })
})
