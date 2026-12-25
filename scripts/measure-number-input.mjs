import { gzipSync } from "node:zlib"
import { resolve } from "node:path"
import { build, version } from "vite"
import vue from "@vitejs/plugin-vue"
import { svelte } from "@sveltejs/vite-plugin-svelte"

console.log(process.version, "vite", version)
for (const [name, entry, plugins] of [
  ["react", "ui/number-input.tsx", []],
  ["vue", "vue/ui/number-input/index.ts", [vue()]],
  ["svelte", "svelte/ui/number-input/index.ts", [svelte()]],
]) {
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
        input: resolve("registry/werewolf", entry),
        preserveEntrySignatures: "strict",
        external: id => /^[a-z@]/i.test(id) && !id.startsWith("@/"),
        output: { format: "es" },
      },
    },
  })
  const chunks = output.filter(item => item.type === "chunk")
  if (!chunks.some(chunk => Object.keys(chunk.modules).some(path => path.includes("number-input")))) throw Error(entry)
  const code = chunks.map(chunk => chunk.code).join("\n")
  console.log(name, Buffer.byteLength(code), gzipSync(code).length)
}
