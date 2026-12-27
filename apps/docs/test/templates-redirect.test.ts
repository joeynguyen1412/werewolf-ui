import { expect, test } from "vitest"

import nextConfig from "../next.config.mjs"

test("/templates is a short link to what /pro sells, in both languages", async () => {
  const redirects = (await nextConfig.redirects!()) as { source: string; destination: string; permanent: boolean }[]
  const to = (source: string) => redirects.find((entry) => entry.source === source)
  const connected = redirects.some((entry) => entry.source === "/pricing")
  expect(to("/templates")).toMatchObject({ destination: connected ? "/pro" : "/pricing", permanent: false })
  expect(to("/vi/templates")).toMatchObject({ destination: connected ? "/pro/vi" : "/vi/pricing", permanent: false })
})
