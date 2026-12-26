// What typing in a list of 200 options costs: each run types "Item 1", deletes it and arrows down ten times, one key per
// frame. Counts what each framework redraws and times each key's script. Compare two revisions on the same machine.
import { start } from "../browser.mjs"

const RUNS = 5
const KEYS = [..."Item 1", ...Array(6).fill("Backspace"), ...Array(10).fill("ArrowDown")]
const items = Array.from({ length: 200 }, (_, i) => ({ value: `i${i}`, label: `Item ${i}` }))
const browser = await start()
try {
  for (const file of ["combobox.tsx", "combobox.vue", "combobox.svelte"]) {
    const runs = []
    for (let run = -1; run < RUNS; run++) {
      const { page } = await browser.scene(file, { props: { items } })
      // The development builds report every React commit and Vue component update to these hooks.
      await page.addInitScript(() => {
        window.redraws = 0
        window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { isDisabled: false, supportsFiber: true, renderers: new Map(), inject: () => 1, checkDCE() {}, onScheduleFiberRoot() {}, onCommitFiberRoot: () => window.redraws++, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {} }
        window.__VUE_DEVTOOLS_GLOBAL_HOOK__ = { enabled: true, emit: event => { if (event === "component:updated") window.redraws++ }, on() {}, once() {}, off() {} }
      })
      await page.reload()
      const field = page.getByRole("combobox")
      await field.focus()
      await page.keyboard.press("ArrowDown")
      await page.getByRole("option").first().waitFor()
      await page.waitForTimeout(300)
      const session = await page.context().newCDPSession(page)
      await session.send("Performance.enable")
      const script = async () => (await session.send("Performance.getMetrics")).metrics.find(metric => metric.name === "ScriptDuration").value
      await page.evaluate(() => { window.redraws = 0 })
      const before = await script()
      for (const key of KEYS) {
        await page.keyboard.press(key === " " ? "Space" : key)
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve))))
      }
      const result = { script: (((await script()) - before) * 1000) / KEYS.length, redraws: await page.evaluate(() => window.redraws) }
      // The first run prepares the server's packages and is left out.
      if (run >= 0) runs.push(result)
      await page.context().close()
    }
    const median = values => values.sort((a, b) => a - b)[Math.floor(values.length / 2)]
    console.log(`${file}: ${median(runs.map(run => run.redraws))} redraws for ${KEYS.length} keys, script ${median(runs.map(run => run.script)).toFixed(1)}ms a key`)
  }
} finally {
  await browser.stop()
}
