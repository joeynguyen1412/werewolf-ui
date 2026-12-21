// Public origin of the docs site and registry. Plain .mjs so scripts and pages share one value.
export const SITE_URL = "https://www.werewolf-ui.dev"

/** Full URL of a registry item, the form `npx werewolf-ui add <url>` takes. */
export const registryItemUrl = (name, base = SITE_URL, framework = "react") =>
  `${base}/r/${framework === "react" ? "" : `${framework}/`}${name}.json`
