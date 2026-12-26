import path from "node:path"
import tailwind from "@tailwindcss/postcss"
import { svelte } from "@sveltejs/vite-plugin-svelte"
import vue from "@vitejs/plugin-vue"

const root = path.resolve(import.meta.dirname, "../../../..")

export default {
  root: import.meta.dirname,
  cacheDir: path.join(root, "node_modules/.vite-playground"),
  plugins: [vue(), svelte()],
  css: { postcss: { plugins: [tailwind()] } },
  resolve: {
    alias: [
      { find: /^@\/registry\//, replacement: `${root}/registry/` },
      { find: /^@\//, replacement: `${root}/apps/docs/` },
    ],
    dedupe: ["react", "react-dom", "vue", "svelte"],
  },
  oxc: { jsx: { runtime: "automatic" } },
  server: { host: "127.0.0.1", port: 0, hmr: false, watch: null, fs: { allow: [root] } },
}
