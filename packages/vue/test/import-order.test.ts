import fs from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"

const UI = path.resolve(import.meta.dirname, "../../../registry/werewolf/vue/ui")

/**
 * Each index.ts exports its component, and the component imports from "." again. A browser runs the component first, before
 * the consts of index.ts exist. Vue reads a function default when the module loads, so a default that names an imported
 * function breaks the import; wrapped in an arrow function it is read on use. The test runner loads modules in another
 * way and does not see the difference, so this reads the source.
 */
test("no prop default names a function imported from its own index.ts", async () => {
  const found: string[] = []
  for (const folder of fs.readdirSync(UI)) {
    const own = (await import(`${UI}/${folder}/index.ts`)) as Record<string, unknown>
    for (const file of fs.readdirSync(path.join(UI, folder)).filter((name) => name.endsWith(".vue"))) {
      const source = fs.readFileSync(path.join(UI, folder, file), "utf8")
      const defaults = /const \{([^}]*)\} = defineProps/.exec(source)?.[1] ?? /withDefaults\(defineProps<[^>]*>\(\), \{([\s\S]*?)\n\}\)/.exec(source)?.[1] ?? ""
      for (const [, name] of defaults.matchAll(/^\s*\w+\s*[=:]\s*([A-Za-z_$][\w$]*),?$/gm))
        if (typeof own[name] === "function") found.push(`${folder}/${file}: ${name}`)
    }
  }
  expect(found).toEqual([])
})
