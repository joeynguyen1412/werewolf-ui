import { spawnSync } from "node:child_process"

const run = (command, args) => {
  const result = spawnSync(command, args, { stdio: "inherit" })
  if (result.status !== 0) process.exit(result.status ?? 1)
}

const refreshLastmod = () => {
  const result = spawnSync(
    process.execPath,
    [
      "--experimental-strip-types",
      "--import",
      "./scripts/register-docs-ts.mjs",
      "scripts/generate-sitemap-lastmod.mjs",
      "--skip-fetch",
    ],
    { stdio: "inherit" },
  )
  if (result.status !== 0) {
    console.log("Sitemap lastmod was not regenerated. The deploy keeps the committed JSON.")
  }
}

refreshLastmod()
run("npx", ["opennextjs-cloudflare", "build"])
run("npx", ["opennextjs-cloudflare", "deploy"])

const hook = process.env.PRO_DEPLOY_HOOK_URL
if (!hook) {
  console.log("PRO_DEPLOY_HOOK_URL is not set; skipping the Pro rebuild.")
} else {
  const response = await fetch(hook, { method: "POST" })
  if (!response.ok) {
    console.error(`Pro rebuild hook answered ${response.status}.`)
    process.exit(1)
  }
  console.log("Pro rebuild requested.")
}
