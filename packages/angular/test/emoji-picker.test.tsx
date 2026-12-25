import { describe, expect, test } from "vitest"

import { EmojiPicker as REmojiPicker } from "@/registry/werewolf/ui/emoji-picker"
import { sameAsReact } from "./helpers/from-react"

const categories = [
  { id: "smileys", label: "Smileys", emojis: [{ emoji: "😀", name: "grinning face", keywords: ["happy"] }, { emoji: "😂", name: "tears of joy" }, { emoji: "🙂", name: "slight smile" }] },
  { id: "custom", label: "Mine", emojis: [{ emoji: "🐺", name: "wolf" }] },
]

describe("EmojiPicker", () => {
  test("default set with frequent emoji", async () => {
    await sameAsReact(<REmojiPicker frequent={["👍", "🐺", "x"]} />, { ignore: /^aria-labelledby$/ })
  })

  test("own categories, columns, labels, no preview", async () => {
    const props = { categories, columns: 2, showPreview: false, labels: { search: "Tìm" } }
    await sameAsReact(<REmojiPicker {...props} />, { ignore: /^aria-labelledby$/ })
  })
})
