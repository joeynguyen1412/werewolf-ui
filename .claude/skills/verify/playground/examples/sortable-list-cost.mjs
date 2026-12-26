// What one drag costs: 240 pointer moves, one per frame, down 220px and back twice over four rows, then the drop. Counts
// what each framework redraws and times the frames. Compare two revisions on the same machine. About 30s.
import { start } from "../browser.mjs"

const MOVES = 240
const RUNS = 5
const browser = await start()
try {
  for (const file of ["sortable-list.tsx", "sortable-list.vue", "sortable-list.svelte"]) {
    const runs = []
    for (let run = -1; run < RUNS; run++) {
      const { page } = await browser.scene(file)
      // The development builds report every React commit and Vue component update to these hooks.
      await page.addInitScript(() => {
        window.redraws = 0
        window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { isDisabled: false, supportsFiber: true, renderers: new Map(), inject: () => 1, checkDCE() {}, onScheduleFiberRoot() {}, onCommitFiberRoot: () => window.redraws++, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {} }
        window.__VUE_DEVTOOLS_GLOBAL_HOOK__ = { enabled: true, emit: event => { if (event === "component:updated") window.redraws++ }, on() {}, once() {}, off() {} }
      })
      await page.reload()
      const box = await page.getByRole("button", { name: "Move Alpha" }).boundingBox()
      const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      await page.mouse.move(at.x, at.y)
      await page.mouse.down()
      const session = await page.context().newCDPSession(page)
      await session.send("Performance.enable")
      const script = async () => (await session.send("Performance.getMetrics")).metrics.find(metric => metric.name === "ScriptDuration").value
      const before = await script()
      const result = await page.evaluate(async ({ at, moves }) => {
        let mutations = 0
        const observer = new MutationObserver(records => { mutations += records.length })
        observer.observe(document.querySelector('[data-slot="sortable-list"]'), { subtree: true, childList: true, attributes: true, characterData: true })
        window.redraws = 0
        const frames = []
        const handle = document.querySelector('[aria-label="Move Alpha"]')
        const send = (type, y) => handle.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: window.lastPointerId, clientX: at.x, clientY: y }))
        let last = await new Promise(requestAnimationFrame)
        for (let i = 1; i <= moves; i++) {
          const phase = (i % 120) / 60
          send("pointermove", at.y + 220 * (phase <= 1 ? phase : 2 - phase))
          const now = await new Promise(requestAnimationFrame)
          frames.push(now - last)
          last = now
        }
        send("pointerup", at.y + 60)
        await new Promise(requestAnimationFrame)
        observer.disconnect()
        return { redraws: window.redraws, mutations, frames, calls: window.scenarioApp.calls.value?.length ?? 0 }
      }, { at, moves: MOVES })
      result.script = ((await script()) - before) * 1000
      // The first run prepares the server's packages and is left out.
      if (run >= 0) runs.push(result)
      await page.context().close()
    }
    const median = values => values.sort((a, b) => a - b)[Math.floor(values.length / 2)]
    const frames = runs.flatMap(run => run.frames).sort((a, b) => a - b)
    console.log(
      `${file}: ${median(runs.map(run => run.calls))} order changes, ${median(runs.map(run => run.redraws))} redraws, ${median(runs.map(run => run.mutations))} DOM mutations, ` +
        `script ${median(runs.map(run => run.script)).toFixed(1)}ms, frames p50 ${frames[Math.floor(frames.length / 2)].toFixed(1)}ms p95 ${frames[Math.floor(frames.length * 0.95)].toFixed(1)}ms max ${frames.at(-1).toFixed(1)}ms`,
    )
  }
} finally {
  await browser.stop()
}
