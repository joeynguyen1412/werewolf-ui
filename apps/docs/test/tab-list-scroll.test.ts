import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"

// overflow-x-auto alone makes the other axis scroll too (CSS turns visible into auto). Every tab and toggle extends its
// hit area to 44px on touch, taller than an sm or md list, so the list scrolls up and down under a finger.
const ROOT = path.resolve(__dirname, "../../..")
const files = execFileSync("git", ["ls-files", "apps/docs", "registry/werewolf"], { cwd: ROOT, encoding: "utf8" })
  .split("\n")
  .filter((file) => file.endsWith(".tsx") && !file.includes("/test/"))

const lists = files.flatMap((file) =>
  [...readFileSync(path.join(ROOT, file), "utf8").matchAll(/<(?:TabsList|ToggleGroup)\b[\s\S]*?className="([^"]*)"/g)]
    .map(([, className]) => ({ file, className: className.split(/\s+/) }))
    .filter(({ className }) => className.includes("overflow-x-auto"))
)

test("a tab or toggle list that scrolls sideways never scrolls up and down", () => {
  expect(lists.length).toBeGreaterThanOrEqual(3)
  for (const { file, className } of lists) expect(className, file).toContain("overflow-y-hidden")
})
