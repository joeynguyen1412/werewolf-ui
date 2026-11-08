import path from "node:path"
import { defineConfig } from "vitest/config"

const root = path.resolve(import.meta.dirname, "../..")

export default defineConfig({
  // A raster import resolves to what Next gives at build time (src, size and a blurred copy), so next/image with
  // placeholder="blur" renders in tests as it does on the site.
  plugins: [
    {
      name: "static-image",
      enforce: "pre",
      load(id) {
        if (!/\.(png|jpe?g|webp|avif)$/.test(id)) return null
        const src = `/_next/static/media/${path.basename(id)}`
        return `export default ${JSON.stringify({ src, width: 2560, height: 1600, blurDataURL: "data:image/webp;base64,UklGRg==" })}`
      },
    },
  ],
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
    testTimeout: 30_000,
  },
})
