import path from "node:path"
import vue from "@vitejs/plugin-vue"
import { defineConfig } from "vitest/config"

const root = path.resolve(import.meta.dirname, "../..")

export default defineConfig({
  plugins: [vue()],
  resolve: {
    // The registry's own import paths, as the root tsconfig.json maps them.
    // The docs app's own paths too, for the test that renders the Vue code its pages print.
    alias: [
      { find: /^@\/registry\//, replacement: `${root}/registry/` },
      { find: /^@\/specs\//, replacement: `${root}/components/` },
      { find: /^@\//, replacement: `${root}/apps/docs/` },
    ],
  },
  oxc: {
    jsx: { runtime: "automatic" },
  },
  server: {
    // The registry lives outside this package.
    fs: { allow: [root] },
  },
  test: {
    include: ["test/**/*.test.{ts,tsx}"],
    environment: "jsdom",
    testTimeout: 30_000,
  },
})
