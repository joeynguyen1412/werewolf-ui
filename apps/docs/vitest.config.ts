import path from "node:path"
import { defineConfig } from "vitest/config"

const root = path.resolve(import.meta.dirname, "../..")

export default defineConfig({
  resolve: {
    // Same paths as tsconfig.json.
    alias: [
      { find: /^@\/registry\//, replacement: `${root}/registry/` },
      { find: /^@\/specs\//, replacement: `${root}/components/` },
      { find: /^@\//, replacement: `${import.meta.dirname}/` },
    ],
  },
  oxc: {
    jsx: { runtime: "automatic" },
  },
  test: {
    include: ["test/**/*.test.{ts,tsx}"],
    environment: "node",
  },
})
