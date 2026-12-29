import fs from "node:fs"
import path from "node:path"
import tailwind from "@tailwindcss/postcss"
import { svelte } from "@sveltejs/vite-plugin-svelte"
import vue from "@vitejs/plugin-vue"
import * as ng from "@angular/compiler-cli"

const root = path.resolve(import.meta.dirname, "../../../..")
const angularIcons = path.join(root, "packages/angular/node_modules/@tabler/icons-angular/dist")

// Compiles the Angular registry and playground scenes once on demand with the Angular AOT compiler, so signal
// inputs/models/queries and strict templates work directly from source. Non-Angular runs pay nothing.
const angularAot = () => {
  let compiled
  const ensureCompiled = () => {
    if (compiled) return compiled
    const { options, rootNames } = ng.readConfiguration(path.join(root, "packages/angular/tsconfig.json"))
    const compilerOptions = {
      ...options,
      outDir: undefined,
      noEmit: false,
      declaration: false,
      noPropertyAccessFromIndexSignature: false,
      sourceMap: true,
      inlineSources: true,
    }
    const scenes = ["examples", "scratch"].flatMap(folder => {
      const dir = path.join(import.meta.dirname, folder)
      if (!fs.existsSync(dir)) return []
      return fs.readdirSync(dir).filter(name => name.endsWith(".ts")).map(name => path.join(dir, name))
    })
    const files = new Map()
    const host = ng.createCompilerHost({ options: compilerOptions })
    host.writeFile = (fileName, data) => files.set(path.resolve(fileName), data)
    const program = new ng.NgtscProgram([...rootNames, ...scenes], compilerOptions, host)
    const diags = [
      ...program.getTsOptionDiagnostics(),
      ...program.getNgOptionDiagnostics(),
      ...program.getTsSyntacticDiagnostics(),
      ...program.getNgStructuralDiagnostics(),
      ...program.getTsSemanticDiagnostics(),
      ...program.getNgSemanticDiagnostics(),
    ].filter(diag => diag.category === 1)
    if (diags.length) throw new Error(ng.formatDiagnostics(diags))
    program.emit()
    compiled = files
    return compiled
  }

  return {
    name: "werewolf-angular-aot",
    enforce: "pre",
    transform(code, id) {
      const file = id.split("?")[0]
      if (!file.endsWith(".ts")) return null
      if (!file.startsWith(`${root}/registry/werewolf/angular/`) && !/@(?:Component|Directive|Injectable)\s*\(/.test(code)) return null
      const files = ensureCompiled()
      const jsPath = path.resolve(file.replace(/\.ts$/, ".js"))
      const output = files.get(jsPath)
      if (!output) return null
      const mapText = files.get(`${jsPath}.map`)
      return { code: output, map: mapText ? JSON.parse(mapText) : null }
    },
  }
}

export default {
  root: import.meta.dirname,
  cacheDir: path.join(root, "node_modules/.vite-playground"),
  plugins: [angularAot(), vue(), svelte()],
  css: { postcss: { plugins: [tailwind()] } },
  resolve: {
    alias: [
      { find: /^@tabler\/icons-angular\/icons\/(.+)$/, replacement: `${angularIcons}/esm/icons/$1.mjs` },
      { find: /^@tabler\/icons-angular$/, replacement: `${angularIcons}/fesm2022/tabler-icons-angular.mjs` },
      { find: /^@\/registry\//, replacement: `${root}/registry/` },
      { find: /^@\//, replacement: `${root}/apps/docs/` },
    ],
    dedupe: ["react", "react-dom", "vue", "svelte", "@angular/core", "@angular/common", "@angular/platform-browser", "@angular/compiler", "rxjs"],
  },
  oxc: { jsx: { runtime: "automatic" } },
  server: { host: "127.0.0.1", port: 0, hmr: false, watch: null, fs: { allow: [root] } },
}
