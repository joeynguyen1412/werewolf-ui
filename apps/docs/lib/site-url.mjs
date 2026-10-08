// Public origin of the docs site and registry. Plain .mjs so scripts and pages share one value.
export const SITE_URL = "https://werewolf-ui.vercel.app"

/** Full URL of a registry item, the form `npx shadcn add` takes with no `components.json` setup. */
export const registryItemUrl = (name, base = SITE_URL) => `${base}/r/${name}.json`
