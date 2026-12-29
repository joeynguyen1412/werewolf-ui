// Plays apps/docs/test/carousel-scenarios.json in Chromium and verifies browser-only container resize geometry,
// RTL viewport alignment, single-stride drag settlement, and Tab traversal across inert hidden slides.
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"
import { runScenarios } from "../scenarios.mjs"

await runScenarios({
  data: new URL("../../../../../apps/docs/test/carousel-scenarios.json", import.meta.url),
  files: ["carousel.tsx", "carousel.vue", "carousel.svelte"],
})
const scenarioExit = process.exitCode ?? 0

const browser = await start()
let browserFailed = 0
try {
  const files = ["carousel.tsx", "carousel.vue", "carousel.svelte"]
  for (const file of files) {
    const check = async (name, options, run) => {
      const { page, errors } = await browser.scene(file, options)
      try {
        await run(page)
        assert.deepEqual(errors, [])
        console.log(`${file}: ${name}: ok`)
      } catch (error) {
        browserFailed++
        console.error(`${file}: ${name}: ${why(error)}`)
      } finally {
        await page.context().close()
      }
    }

    await check("carousel.resize: container resize mid-settling and mid-drag aligns active slide with viewport", { props: { width: 400 } }, async (page) => {
      await page.locator('[data-slot="carousel-next"]').click()
      await page.waitForTimeout(40)
      await page.evaluate(() => window.set({ width: 240 }))
      await page.waitForTimeout(350)
      const boxes = await page.evaluate(() => {
        const vp = document.querySelector('[data-slot="carousel-viewport"]').getBoundingClientRect()
        const slide = document.querySelectorAll('[data-slot="carousel-item"]')[1].getBoundingClientRect()
        return { vpX: vp.x, vpW: vp.width, sX: slide.x, sW: slide.width }
      })
      assert.ok(Math.abs(boxes.vpX - boxes.sX) <= 1, `settled x mismatch ${boxes.vpX} vs ${boxes.sX}`)
      assert.ok(Math.abs(boxes.vpW - boxes.sW) <= 1 && Math.abs(boxes.vpW - 240) <= 1, `width mismatch ${boxes.vpW} vs ${boxes.sW}`)

      // Resize mid-drag and release: advances one slide and settles aligned to new width.
      const vp = page.locator('[data-slot="carousel-viewport"]')
      const vpBox = await vp.boundingBox()
      await page.mouse.move(vpBox.x + vpBox.width / 2, vpBox.y + vpBox.height / 2)
      await page.mouse.down()
      await page.mouse.move(vpBox.x + vpBox.width / 2 - 80, vpBox.y + vpBox.height / 2)
      await page.evaluate(() => window.set({ width: 520 }))
      await page.waitForTimeout(30)
      await page.mouse.up()
      await page.waitForTimeout(350)
      const boxes2 = await page.evaluate(() => {
        const v = document.querySelector('[data-slot="carousel-viewport"]').getBoundingClientRect()
        const s = document.querySelectorAll('[data-slot="carousel-item"]')[2].getBoundingClientRect()
        return { vpX: v.x, vpW: v.width, sX: s.x, sW: s.width }
      })
      assert.ok(Math.abs(boxes2.vpX - boxes2.sX) <= 1, `mid-drag resize x mismatch ${boxes2.vpX} vs ${boxes2.sX}`)
      assert.ok(Math.abs(boxes2.vpW - 520) <= 1 && Math.abs(boxes2.sW - 520) <= 1, `mid-drag resize width ${boxes2.vpW} vs ${boxes2.sW}`)
    })

    await check("carousel.axis: RTL slide aligns with viewport after dynamic dir change", {}, async (page) => {
      await page.evaluate(() => { document.documentElement.dir = "rtl" })
      await page.waitForTimeout(30)
      await page.locator('[data-slot="carousel-next"]').click()
      await page.waitForTimeout(350)
      const boxes = await page.evaluate(() => {
        const vp = document.querySelector('[data-slot="carousel-viewport"]').getBoundingClientRect()
        const slide = document.querySelectorAll('[data-slot="carousel-item"]')[1].getBoundingClientRect()
        return { vpX: vp.x, sX: slide.x }
      })
      assert.ok(Math.abs(boxes.vpX - boxes.sX) <= 1, `RTL slide 1 misaligned: viewport x=${boxes.vpX}, slide x=${boxes.sX}`)
    })

    await check("carousel.reveal: Tab skips inert hidden slides and blocks programmatic focus on inert controls", {}, async (page) => {
      const triedInert = await page.evaluate(() => {
        const hiddenBtn = document.getElementById("slide-1-btn")
        hiddenBtn.focus()
        return document.activeElement === hiddenBtn
      })
      assert.equal(triedInert, false)

      await page.locator("#slide-0-input").focus()
      const visited = []
      for (let step = 0; step < 6; step++) {
        await page.keyboard.press("Tab")
        const id = await page.evaluate(() => document.activeElement?.getAttribute("data-slot") || document.activeElement?.id || "")
        visited.push(id)
        if (id === "after") break
      }
      assert.ok(!visited.includes("slide-1-btn") && !visited.includes("slide-2-btn"), `visited inert slide control: ${visited.join(", ")}`)
      assert.deepEqual(visited, ["carousel-previous", "carousel-next", "carousel-indicator", "after"])
    })

    await check("carousel.stride: wide single swipe advances one slide and aligns cleanly", { props: { width: 400 } }, async (page) => {
      const vp = page.locator('[data-slot="carousel-viewport"]')
      const vpBox = await vp.boundingBox()
      await page.mouse.move(vpBox.x + vpBox.width - 60, vpBox.y + vpBox.height / 2)
      await page.mouse.down()
      await page.mouse.move(vpBox.x + 60, vpBox.y + vpBox.height / 2)
      await page.mouse.up()
      await page.waitForTimeout(350)
      assert.equal(await page.locator('[data-slot="carousel"] [aria-live="polite"]').textContent(), "2 of 3")
      const boxes = await page.evaluate(() => {
        const v = document.querySelector('[data-slot="carousel-viewport"]').getBoundingClientRect()
        const s = document.querySelectorAll('[data-slot="carousel-item"]')[1].getBoundingClientRect()
        return { vpX: v.x, sX: s.x }
      })
      assert.ok(Math.abs(boxes.vpX - boxes.sX) <= 1, `stride x mismatch ${boxes.vpX} vs ${boxes.sX}`)
    })
  }
} finally {
  await browser.stop()
}

process.exitCode = scenarioExit || browserFailed ? 1 : 0
