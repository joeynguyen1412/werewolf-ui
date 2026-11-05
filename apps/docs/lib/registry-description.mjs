// The site's registry description, served at /.well-known/werewolf-registry.json (rewritten to app/api/registry-description).
// The local MCP server reads `related` from this one origin only, to find other registries' indexes. The list comes from
// the WEREWOLF_RELATED_REGISTRIES environment variable (comma-separated base URLs), never from code.
import { SITE_URL, registryItemUrl } from "./site-url.mjs"

const MAX_RELATED = 10

/**
 * Plain https base URLs, without credentials, query or fragment, trailing slash trimmed, no duplicates, at most ten.
 * @param {string | undefined} value
 */
export function relatedRegistries(value) {
  const bases = []
  for (const part of (value ?? "").split(",")) {
    const text = part.trim()
    if (!text) continue
    let url
    try { url = new URL(text) } catch { continue }
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) continue
    const base = url.href.replace(/\/+$/, "")
    if (!bases.includes(base)) bases.push(base)
  }
  return bases.slice(0, MAX_RELATED)
}

/**
 * No index (the catalog ships inside the npm package) and no sign-in: there is nothing to sign in to here.
 * @param {Record<string, string | undefined>} [env]
 */
export function registryDescription(env = process.env) {
  return { schemaVersion: 1, namespace: "@werewolf", url: registryItemUrl("{name}", SITE_URL), related: relatedRegistries(env.WEREWOLF_RELATED_REGISTRIES) }
}
