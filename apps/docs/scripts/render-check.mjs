// Render check for the docs site: the same check as `npx werewolf-ui check` (packages/cli/src/render-check.mjs), run
// from this repository against the docs dev server.
//
//   npm run check:render -w @werewolf-ui/docs -- [--json] <url> [<url> ...]
//
// Start the docs first (npm run dev). CHROME_PATH points at another Chromium build if Playwright's own is missing.
// Findings are candidates for a person to look at, not a verdict: look at the screenshots.
import { renderCheck } from '../../../packages/cli/src/render-check.mjs'

const args = process.argv.slice(2)
const json = args.includes('--json')
const urls = args.filter(arg => arg !== '--json')
if (urls.length === 0) {
  console.error('Usage: npm run check:render -w @werewolf-ui/docs -- [--json] <url> [<url> ...]')
  process.exit(2)
}

const { screenshotsDir, pages } = await renderCheck({ urls, projectRoot: process.cwd() })
if (json) console.log(JSON.stringify({ screenshotsDir, pages }, null, 2))
else {
  for (const page of pages) {
    console.log(`${page.url} ${page.view} ${page.theme}: ${page.findings.length ? `${page.findings.length} finding(s)` : 'none'}`)
    for (const f of page.findings) console.log(`  ${f.name}: ${f.where}: ${f.note}`)
  }
  console.log(`Screenshots in ${screenshotsDir}`)
}
process.exitCode = pages.some(page => page.findings.length) ? 1 : 0
