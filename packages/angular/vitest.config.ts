import path from "node:path"
import { defineConfig } from "vitest/config"

const root = path.resolve(import.meta.dirname, "../..")
const compiled = path.resolve(import.meta.dirname, ".compiled/registry")
const icons = path.resolve(import.meta.dirname, "node_modules/@tabler/icons-angular/dist")

export default defineConfig({
  resolve: {
    alias: [
      // The Angular components run as the Angular compiler wrote them (npm run compile); the files without a decorator
      // that they share with React are read from the registry.
      { find: /^@\/registry\/werewolf\/angular\/(?!.*\.json$)/, replacement: `${compiled}/werewolf/angular/` },
      // npm keeps the icons beside this package (they pin their icon data), where the registry files don't look.
      { find: /^@tabler\/icons-angular\/icons\/(.+)$/, replacement: `${icons}/esm/icons/$1.mjs` },
      { find: /^@tabler\/icons-angular$/, replacement: `${icons}/fesm2022/tabler-icons-angular.mjs` },
      { find: /^@\/registry\//, replacement: `${root}/registry/` },
      { find: /^@\/specs\//, replacement: `${root}/components/` },
      { find: /^@\//, replacement: `${root}/apps/docs/` },
    ],
  },
  oxc: { jsx: { runtime: "automatic" } },
  server: { fs: { allow: [root] } },
  test: {
    include: ["test/**/*.test.{ts,tsx}"],
    environment: "jsdom",
    setupFiles: ["test/helpers/setup.ts"],
    testTimeout: 30_000,
  },
})
