// Nightly render check: every page of the site's own sitemap, on a production build running on this computer.
// .github/workflows/render-check.yml runs it; what counts as news is in nightly-render-report.mjs.
//
//   node scripts/nightly-render-check.mjs --out <new folder> [--previous <last night's folder>] [--base http://localhost:3100]
//
// Exit 0 means the check finished, with or without faults: read report.json. Any other exit means there is no result.
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'

import { renderCheck } from '../../../packages/cli/src/render-check.mjs'
import { buildReport, changedPaths, markdown, openBefore, placesOf, withoutKnown } from './nightly-render-report.mjs'

const JOBS = 4
// A second look at a few pages runs one page at a time, so a busy computer can't repeat a false alarm.
const CALM = 20
const MAX_PICTURES = 20
const MAX_DOWN = 0.1

/** The app at /pro is another repository's. Its license page is the one page there that this app serves. */
export function sitemapPages(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(([, loc]) => new URL(loc).pathname)
    .filter(page => page === '/pro/license' || !/^\/pro(?:\/|$)/.test(page))
}

async function pool(items, size, work) {
  const queue = [...items]
  await Promise.all(Array.from({ length: Math.min(size, queue.length) }, async () => {
    while (queue.length) await work(queue.shift())
  }))
}

// The page functions below run in the browser.
function hydrated() {
  return [...document.querySelectorAll('body *')].some(el => Object.keys(el).some(key => key.startsWith('__reactFiber$')))
}

function drawRing({ x, y, width, height }) {
  const ring = document.createElement('div')
  ring.id = 'nightly-ring'
  ring.style.cssText = `position:fixed;z-index:2147483647;pointer-events:none;border:3px solid red;border-radius:6px;left:${x - scrollX - 6}px;top:${y - scrollY - 6}px;width:${width + 12}px;height:${height + 12}px;box-sizing:border-box`
  document.documentElement.append(ring)
}

function clearRing() {
  document.getElementById('nightly-ring')?.remove()
}

/** What a person sees with the fault in the middle of the window, ringed. A finding about the whole page has no box. */
async function takePicture(page, box, file) {
  const { height } = page.viewportSize()
  const fitsFirstWindow = !box || box.y + box.height <= height
  const top = fitsFirstWindow ? 0 : Math.max(0, box.height > height ? box.y - 80 : box.y + box.height / 2 - height / 2)
  await page.evaluate(y => window.scrollTo(0, y), top)
  await page.waitForTimeout(400)
  if (box) await page.evaluate(drawRing, box)
  await page.screenshot({ path: file })
  await page.evaluate(clearRing)
}

/** Two faults on purpose: a page wider than its window, and a button no rule excuses. */
export const PLANTED = '<!doctype html><title>canary</title><body style="margin:0"><button style="all:unset;display:block;width:10px;height:10px">x</button><div style="width:3000px;height:10px"></div>'

/** If the check misses the planted faults, a night without findings means nothing. */
async function proveItSees(check, out) {
  const server = http.createServer((_, res) => res.setHeader('content-type', 'text/html').end(PLANTED))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  try {
    const { pages } = await check({ urls: [`http://127.0.0.1:${server.address().port}/`], projectRoot: process.cwd(), loopbackOnly: true, tmpdir: out })
    const names = new Set(pages.flatMap(page => page.findings.map(finding => finding.name)))
    for (const name of ['overflow', 'small-target']) if (!names.has(name)) throw new Error(`The check does not see a planted ${name} fault, so its result can't be trusted.`)
  } finally {
    server.close()
  }
}

/**
 * Runs both looks and writes report.json, README.md and the pictures to `out`. Throws when there is no result.
 * @param {{ base: string, out: string, screenshots?: string, previousDir?: string, known: import('./nightly-render-report.mjs').Known[], commit: string, runUrl: string,
 *   check?: (options: any) => Promise<{ screenshotsDir: string, pages: any[] }>, fetchPage?: (url: string, init?: RequestInit) => Promise<Response>, log?: (line: string) => void }} options
 */
export async function nightlyCheck({ base, out, previousDir, known, commit, runUrl, check = renderCheck, fetchPage = fetch, log = console.log, screenshots }) {
  const startedAt = new Date().toISOString()
  const shotsDir = screenshots ?? out
  const previous = previousDir ? JSON.parse(await readFile(path.join(previousDir, 'report.json'), 'utf8')) : null
  await proveItSees(check, shotsDir)
  const paths = sitemapPages(await (await fetchPage(`${base}/sitemap.xml`)).text())
  if (!paths.length) throw new Error('The sitemap lists no pages.')

  // Only the second look keeps its full-page screenshots: the first takes hundreds.
  async function look(pages, jobs, onFinding) {
    const looks = []
    let done = 0
    await pool(pages, jobs, async page => {
      const asleep = []
      const down = note => looks.push({ path: page, view: 'desktop', theme: 'dark', findings: [{ name: 'page-load', where: 'page', note }] })
      try {
        const { status } = await fetchPage(`${base}${page}`, { redirect: 'manual' })
        if (status !== 200) return down(`answers ${status}`)
        const result = await check({
          urls: [`${base}${page}`], projectRoot: process.cwd(), loopbackOnly: true, tmpdir: shotsDir,
          onPage: async ({ page: tab, view, theme, findings }) => {
            if (!await tab.evaluate(hydrated)) asleep.push(view)
            for (const finding of findings) await onFinding?.({ tab, path: page, view, theme, finding })
          },
        })
        if (!onFinding) await rm(result.screenshotsDir, { recursive: true, force: true })
        if (asleep.length) return down('its scripts did not start')
        looks.push(...result.pages.map(({ view, theme, findings }) => ({ path: page, view, theme, findings })))
      } catch (error) {
        down(String(error?.message ?? error).split('\n')[0].replaceAll(base, ''))
      } finally {
        done += 1
        if (done % 20 === 0 || done === pages.length) log(`${done} of ${pages.length} pages`)
      }
    })
    const downCount = new Set(looks.filter(l => l.findings.some(f => f.name === 'page-load')).map(l => l.path)).size
    return { looks, downCount }
  }

  const { looks: first, downCount } = await look(paths, JOBS)
  if (downCount > paths.length * MAX_DOWN) throw new Error(`${downCount} of ${paths.length} pages did not load: the site or the check is broken, so there is no result.`)

  const seen = placesOf(withoutKnown(first, known).looks)
  const changed = changedPaths(previous, seen, known)
  const before = openBefore(previous, known)
  const pictures = new Map()
  await mkdir(path.join(out, 'pictures'), { recursive: true })
  log(`Second look at ${changed.length} pages`)
  const { looks: second } = await look(changed, changed.length > CALM ? JOBS : 1, async ({ tab, path: page, view, theme, finding }) => {
    const [place] = placesOf([{ path: page, view, theme, findings: [finding] }]).values()
    if (!seen.has(place.id) || before.has(place.id) || pictures.has(place.key) || pictures.size >= MAX_PICTURES) return
    const file = `pictures/${finding.name}-${createHash('sha1').update(place.key).digest('hex').slice(0, 8)}.png`
    pictures.set(place.key, file)
    await takePicture(tab, finding.box, path.join(out, file))
  })

  const report = buildReport({ first, second, previous, known, paths, run: { commit, startedAt, finishedAt: new Date().toISOString(), url: runUrl } })
  for (const fault of report.faults) {
    const taken = pictures.get(fault.key)
    if (taken) fault.picture = taken
    else if (fault.picture) await copyFile(path.join(previousDir, fault.picture), path.join(out, fault.picture))
  }
  await writeFile(path.join(out, 'report.json'), `${JSON.stringify(report, null, 2)}\n`)
  await writeFile(path.join(out, 'README.md'), markdown(report))
  return report
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { values } = parseArgs({ options: { out: { type: 'string' }, previous: { type: 'string' }, screenshots: { type: 'string' }, base: { type: 'string', default: 'http://localhost:3100' } } })
  if (!values.out) {
    console.error('Usage: node scripts/nightly-render-check.mjs --out <new folder> [--previous <folder>] [--base <url>]')
    process.exit(2)
  }
  await mkdir(values.out, { recursive: true })
  if (values.screenshots) await mkdir(values.screenshots, { recursive: true })
  const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_SHA } = process.env
  const report = await nightlyCheck({
    base: values.base.replace(/\/$/, ''), out: path.resolve(values.out), screenshots: values.screenshots && path.resolve(values.screenshots),
    previousDir: values.previous && path.resolve(values.previous),
    known: JSON.parse(await readFile(new URL('./nightly-render-known.json', import.meta.url), 'utf8')),
    commit: GITHUB_SHA ?? 'local', runUrl: GITHUB_RUN_ID ? `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}` : '',
  })
  console.log(markdown(report))
}
