// Swipe actions lie under their row. A closed row has to hide them from the last pixel, which no class check can say:
// the lists are drawn once as they are and once with the actions taken out, and the two pictures have to match.
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"

const { scene, stop } = await start()
let failed = false

const HIDE = '[data-slot$="-actions"] { visibility: hidden !important; }'

/** Pixels that differ between two screenshots of one size, counted in the page, which can decode them. */
const differences = (page, first, second) =>
  page.evaluate(
    async ([first, second]) => {
      const pixels = async data => {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob())
        const canvas = new OffscreenCanvas(image.width, image.height)
        const context = canvas.getContext("2d")
        context.drawImage(image, 0, 0)
        return context.getImageData(0, 0, image.width, image.height).data
      }
      const [a, b] = [await pixels(first), await pixels(second)]
      let count = 0
      for (let at = 0; at < a.length; at += 4) if (a[at] !== b[at] || a[at + 1] !== b[at + 1] || a[at + 2] !== b[at + 2]) count++
      return count
    },
    [first, second],
  )

async function painted(page) {
  const shot = async () => (await page.screenshot({ animations: "disabled" })).toString("base64")
  const asIs = await shot()
  const style = await page.addStyleTag({ content: HIDE })
  const without = await shot()
  await style.evaluate(element => element.remove())
  return differences(page, asIs, without)
}

const container = (page, title) => page.locator('[data-slot="list-swipe-container"]').filter({ hasText: title })
const opacity = locator => locator.evaluate(element => Number(getComputedStyle(element).opacity))

const rtl = page => page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"))

/** What a press in the middle of an action reaches: the action itself once the row has slid off it. */
const uncovered = action =>
  action.evaluate(button => {
    const box = button.getBoundingClientRect()
    return button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
  })

async function drag(page, row, dx) {
  const box = await row.boundingBox()
  const y = box.y + box.height / 2
  const from = box.x + box.width / 2
  await page.mouse.move(from, y)
  await page.mouse.down()
  for (let step = 1; step <= 6; step++) await page.mouse.move(from + (dx * step) / 6, y)
}

const CHECKS = {
  async "a closed row paints nothing of its actions, at any position"({ page }) {
    for (const [x, y] of [[0, 0], [0.25, 0.25], [0.5, 0.5], [0.75, 0.75], [0.33, 0.67]]) {
      await page.evaluate(([x, y]) => (document.querySelector("#app").style.translate = `${x}px ${y}px`), [x, y])
      assert.equal(await painted(page), 0, `pixels painted with the lists moved by ${x}, ${y}`)
    }
  },
  async "dragging and an open row show the actions, and a closed one hides them after it has moved"({ page }) {
    const row = container(page, "grouped trailing")
    const actions = row.locator('[data-slot="list-trailing-actions"]')
    await drag(page, row, -120)
    assert.equal(await opacity(actions), 1, "while dragged")
    await page.mouse.up()
    await page.waitForTimeout(400)
    assert.equal(await opacity(actions), 1, "while open")
    // A press on the open row closes it.
    await row.locator('[data-slot="list-swipe-foreground"]').click({ position: { x: 300, y: 10 } })
    assert.equal(await opacity(actions), 1, "while closing")
    await page.waitForTimeout(400)
    assert.equal(await opacity(actions), 0, "closed")
    assert.equal(await painted(page), 0, "pixels painted after closing")
  },
  async "a leading swipe shows the leading actions only"({ page }) {
    const row = container(page, "cards both")
    await drag(page, row, 120)
    assert.equal(await opacity(row.locator('[data-slot="list-leading-actions"]')), 1)
    assert.equal(await opacity(row.locator('[data-slot="list-trailing-actions"]')), 0)
    await page.mouse.up()
  },
  async "keyboard focus reaches an action and shows it"({ page }) {
    const row = container(page, "grouped trailing")
    const actions = row.locator('[data-slot="list-trailing-actions"]')
    await actions.getByRole("button", { name: "Delete" }).focus()
    assert.equal(await opacity(actions), 1)
    await page.keyboard.press("Tab")
    await page.waitForTimeout(400)
    assert.equal(await opacity(actions), 0, "hidden again once focus has left")
  },
  // Right to left the leading actions lie on the right and the trailing ones on the left, so both drags turn round.
  async "right to left, each drag uncovers the actions on the side the row leaves"({ page }) {
    await rtl(page)
    for (const [title, dx, slot, label] of [
      ["grouped trailing", 140, "list-trailing-actions", "Delete"],
      ["cards leading", -140, "list-leading-actions", "Pin"],
      ["cards both", 140, "list-trailing-actions", "Archive"],
      ["grouped both", -140, "list-leading-actions", "Pin"],
    ]) {
      const row = container(page, title)
      const actions = row.locator(`[data-slot="${slot}"]`)
      await drag(page, row, dx)
      await page.mouse.up()
      await page.waitForTimeout(400)
      assert.equal(await opacity(actions), 1, `${title}: painted`)
      assert.equal(await uncovered(actions.getByRole("button", { name: label })), true, `${title}: uncovered`)
      assert.equal(await row.getAttribute("data-swipe-exposed"), dx > 0 ? "left" : "right", `${title}: side`)
      await row.locator('[data-slot="list-swipe-foreground"]').click()
      await page.waitForTimeout(400)
      assert.equal(await opacity(actions), 0, `${title}: closed`)
    }
    const row = container(page, "grouped trailing")
    await drag(page, row, -140)
    await page.mouse.up()
    assert.equal(await row.getAttribute("data-swipe-exposed"), null, "nothing lies on the other side")
    assert.equal(await painted(page), 0, "pixels painted after closing")
  },
  async "right to left, keyboard focus uncovers the action it lands on"({ page }) {
    await rtl(page)
    for (const [title, slot, label] of [
      ["grouped trailing", "list-trailing-actions", "Delete"],
      ["cards leading", "list-leading-actions", "Pin"],
    ]) {
      const action = container(page, title).locator(`[data-slot="${slot}"]`).getByRole("button", { name: label })
      await action.focus()
      await page.waitForTimeout(400)
      assert.equal(await uncovered(action), true, title)
      await action.blur()
    }
  },
}

const wanted = process.argv[2]
const FRAMEWORKS = { react: "tsx", vue: "vue", svelte: "svelte" }

try {
  for (const file of Object.values(FRAMEWORKS).map(extension => `list-swipe-paint.${extension}`)) {
    if (wanted && !file.endsWith(FRAMEWORKS[wanted])) continue
    for (const theme of ["light", "dark"]) {
      for (const scale of [1, 2, 3]) {
        const session = await scene(file, { view: "phone", theme, scale })
        const names = scale === 1 ? Object.keys(CHECKS) : [Object.keys(CHECKS)[0]]
        await session.page.setViewportSize({ width: 393, height: 852 })
        for (const name of names) {
          try {
            await session.page.reload()
            await session.page.waitForSelector("body[data-ready]")
            await CHECKS[name](session)
            assert.deepEqual(session.errors, [])
            console.log(`${file} ${theme} @${scale}x: ${name}: ok`)
          } catch (error) {
            failed = true
            console.error(`${file} ${theme} @${scale}x: ${name}: ${why(error)}`)
            await session.shot(`${file}-failed`)
          }
        }
        await session.page.context().close()
      }
    }
  }
} finally {
  await stop()
}
process.exitCode = failed ? 1 : 0
