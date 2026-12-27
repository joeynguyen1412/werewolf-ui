import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"

// overflow-x-auto alone makes the other axis scroll too (CSS turns visible into auto), and the 44px hit area of a tab
// or toggle is taller than an sm or md list. jsdom has no layout, so these tests read the classes that hold the height.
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

const SOURCES = {
  tabs: ["ui/tabs.tsx", "vue/ui/tabs/index.ts", "svelte/ui/tabs/index.ts", "angular/ui/tabs.ts"],
  toggleGroup: ["ui/toggle-group.tsx", "vue/ui/toggle-group/index.ts", "svelte/ui/toggle-group/index.ts", "angular/ui/toggle-group.ts"],
}
const source = (file: string) => readFileSync(path.join(ROOT, "registry/werewolf", file), "utf8")

test.each(SOURCES.tabs)("%s keeps hit areas and the underline bar out of the scroll height", (file) => {
  const text = source(file)
  const trigger = text.slice(text.indexOf("const tabsTriggerVariants"), text.indexOf("const tabsIndicatorVariants"))
  expect(trigger).toMatch(/^\s+"contain-layout",$/m)
  expect(text).toMatch(/const tabsIndicatorLayerClassName = "[^"]*\binset-0 contain-layout"/)
  expect(text).toMatch(/segmented: "inline-flex [^"]*\balign-top\b/)
})

test.each(SOURCES.toggleGroup)("%s keeps hit areas out of the scroll height", (file) => {
  expect(source(file)).toContain('const toggleGroupItemClassName = "contain-layout"')
})
