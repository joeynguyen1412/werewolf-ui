// Production JavaScript size of components in each framework: node scripts/measure-component.mjs number-input
// Each entry bundles its local imports into minified ES2022 modules. Package imports stay external.
import { existsSync } from "node:fs"
import { gzipSync } from "node:zlib"
import { resolve } from "node:path"
import { build, version } from "vite"
import vue from "@vitejs/plugin-vue"
import { svelte } from "@sveltejs/vite-plugin-svelte"

const names = process.argv.slice(2)
const frameworks = [
  ["react", name => `ui/${name}.tsx`, []],
  ["vue", name => `vue/ui/${name}/index.ts`, [vue()]],
  ["svelte", name => `svelte/ui/${name}/index.ts`, [svelte()]],
]
const source = path => resolve("registry/werewolf", path)

if (!names.length) throw Error("Name a component: node scripts/measure-component.mjs number-input")
for (const name of names) {
  if (!frameworks.some(([, entry]) => existsSync(source(entry(name))))) throw Error(`No component ${name} in registry/werewolf`)
}

console.log(process.version, "vite", version)
for (const name of names) {
  for (const [framework, entry, plugins] of frameworks) {
    const input = source(entry(name))
    if (!existsSync(input)) {
      console.log(name, framework, "has no source")
      continue
    }
    const { output } = await build({
      configFile: false,
      logLevel: "error",
      plugins,
      resolve: { alias: { "@/registry": resolve("registry") } },
      build: {
        write: false,
        minify: true,
        target: "es2022",
        rollupOptions: {
          input,
          preserveEntrySignatures: "strict",
          external: id => /^[a-z@]/i.test(id) && !id.startsWith("@/"),
          output: { format: "es" },
        },
      },
    })
    const chunks = output.filter(item => item.type === "chunk")
    if (!chunks.some(chunk => Object.keys(chunk.modules).includes(input))) throw Error(input)
    const code = chunks.map(chunk => chunk.code).join("\n")
    console.log(name, framework, "minified", Buffer.byteLength(code), "gzip", gzipSync(code).length)
  }
}
