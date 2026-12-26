import { mkdtemp } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { createServer } from "vite"
import { launch, loadChromium, pinToLoopback, VIEWS } from "../../../../packages/cli/src/render-check.mjs"

const DOCS = "http://localhost:3100"

/** A failure as one line of a log. A message of its own on an assertion leaves out the two values, so they are added. */
export function why(error) {
  if (error.code !== "ERR_ASSERTION") return error.message
  const show = value => (value instanceof RegExp ? String(value) : JSON.stringify(value))
  return `${error.message.split("\n")[0]} (expected ${show(error.expected)}, actual ${show(error.actual)})`
}

/** Starts Chromium. `scene("switch.vue")` opens a playground scene and `docs("/components/switch")` a docs page. A scene reads `props` from window.scenarioProps. */
export async function start() {
  const browser = await launch(await loadChromium({ projectRoot: import.meta.dirname }), process.env)
  let playground
  // A new server for every run: a long-running one kept serving a component's old code after a revert.
  const servePlayground = async () => {
    const server = await createServer({ configFile: path.join(import.meta.dirname, "vite.config.mjs"), logLevel: "error" })
    await server.listen()
    return { server, url: `http://127.0.0.1:${server.httpServer.address().port}` }
  }
  const folder = await mkdtemp(path.join(os.tmpdir(), "werewolf-verify-"))

  async function visit(url, ready, { view = "desktop", theme = "dark", props, scale = 1 } = {}) {
    const { viewport, touch } = VIEWS.find(entry => entry.name === view)
    const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, colorScheme: theme, deviceScaleFactor: scale })
    await pinToLoopback(context)
    // What a scene reads before it first draws, and the pointer a scripted cancel has to name.
    await context.addInitScript(props => {
      window.scenarioProps = props
      addEventListener("pointerdown", event => { window.lastPointerId = event.pointerId }, true)
    }, props)
    const page = await context.newPage()
    const errors = []
    page.on("pageerror", error => errors.push(String(error)))
    page.on("console", message => {
      // The blocked requests are the ones pinToLoopback stops, so they say nothing about the page.
      if (["error", "warning"].includes(message.type()) && !message.text().includes("ERR_FAILED")) errors.push(message.text())
    })
    await page.goto(url)
    await ready(page).catch(cause => {
      throw new Error(`${url} did not get ready. Page errors: ${errors.join(" | ") || "none"}`, { cause })
    })
    let shots = 0
    const shot = async name => {
      const file = path.join(folder, `${++shots}-${name}-${view}-${theme}.png`)
      await page.screenshot({ path: file })
      console.log(file)
    }
    return { page, errors, shot }
  }

  return {
    scene: async (name, options = {}) => {
      const { url } = await (playground ??= servePlayground())
      const query = new URLSearchParams({ scene: name, theme: options.theme ?? "dark" })
      return visit(`${url}/?${query}`, page => page.waitForSelector("body[data-ready]", { timeout: 20_000 }), options)
    },
    docs: (route, options = {}) =>
      visit(DOCS + route, async page => {
        await page.evaluate(theme => document.documentElement.setAttribute("data-theme", theme), options.theme ?? "dark")
        await page.waitForLoadState("networkidle")
      }, options),
    stop: async () => {
      await browser.close()
      if (playground) await (await playground).server.close()
    },
  }
}
