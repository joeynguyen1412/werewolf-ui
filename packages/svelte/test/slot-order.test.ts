import fs from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"

const registry = path.resolve(import.meta.dirname, "../../../registry/werewolf")
const ELEMENT = /<[A-Za-z.]+(\s[^<>]*?)data-slot="([a-z0-9-]+)"([^<>]*?)\/?>/gs

/**
 * For each data-slot on an element that spreads the caller's props: whether the spread comes after it, so a caller's
 * own data-slot wins.
 */
function slotOrder(files: string[], spread: RegExp) {
  const order = new Map<string, "caller" | "own">()
  for (const file of files) {
    for (const [, before, slot, after] of fs.readFileSync(file, "utf8").matchAll(ELEMENT)) {
      if (spread.test(after)) order.set(slot, "caller")
      else if (spread.test(before)) order.set(slot, "own")
    }
  }
  return order
}

test("a caller's data-slot names a Svelte part wherever it names the React one, as when a trigger wraps it", () => {
  const react = slotOrder(
    fs.readdirSync(path.join(registry, "ui")).filter((file) => file.endsWith(".tsx")).map((file) => path.join(registry, "ui", file)),
    /\{\.\.\./,
  )
  const ui = path.join(registry, "svelte/ui")
  const svelte = slotOrder(
    fs.readdirSync(ui).flatMap((folder) => fs.readdirSync(path.join(ui, folder)).filter((file) => file.endsWith(".svelte")).map((file) => path.join(ui, folder, file))),
    /\{\.\.\.rest\}/,
  )
  const differ = [...svelte].filter(([slot, order]) => order === "own" && react.get(slot) === "caller").map(([slot]) => slot)
  expect(differ).toEqual([])
})
