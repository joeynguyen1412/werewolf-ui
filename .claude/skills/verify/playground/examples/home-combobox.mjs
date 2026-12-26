// Takes the homepage's pictures of one Combobox interaction, from the React, Vue and Svelte components themselves:
// type "da", then press Enter. It writes apps/docs/components/home/interaction-shots/*.webp, dark and light.
// Run it again when the Combobox, its tokens or story.json change. About 30s.
import assert from "node:assert/strict"
import { writeFile } from "node:fs/promises"
import path from "node:path"
import story from "../../../../../apps/docs/components/home/interaction-shots/story.json" with { type: "json" }
import { start } from "../browser.mjs"

const root = path.resolve(import.meta.dirname, "../../../../..")
const out = path.join(root, "apps/docs/components/home/interaction-shots")
// The site's UI face, so the pictures read like the page around them. It has the Vietnamese letters the story needs.
const font = `/@fs${root}/node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf`
const width = story.width + story.padding * 2
const { scene, stop } = await start()

// A canvas writes lossless WebP at quality 1, so the pictures need no image library.
const webp = (page, png) =>
  page.evaluate(async data => {
    const image = new Image()
    image.src = data
    await image.decode()
    const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height })
    canvas.getContext("2d").drawImage(image, 0, 0)
    return canvas.toDataURL("image/webp", 1)
  }, `data:image/png;base64,${png.toString("base64")}`)

async function fontsOf(page, selector) {
  const session = await page.context().newCDPSession(page)
  await session.send("DOM.enable")
  await session.send("CSS.enable")
  const { root: document } = await session.send("DOM.getDocument")
  const { nodeId } = await session.send("DOM.querySelector", { nodeId: document.nodeId, selector })
  const { fonts } = await session.send("CSS.getPlatformFontsForNode", { nodeId })
  return fonts.map(entry => entry.familyName)
}

try {
  for (const framework of ["react", "vue", "svelte"]) {
    const file = `home-combobox.${framework === "react" ? "tsx" : framework}`
    for (const theme of ["dark", "light"]) {
      const { page, errors } = await scene(file, { theme, scale: 2 })
      await page.emulateMedia({ reducedMotion: "reduce", colorScheme: theme })
      // The pictured name is the token's first family, "Geist".
      await page.addStyleTag({
        content: `@font-face { font-family: Geist; src: url("${font}") } body { padding: 0 } *, *::before, *::after { animation: none !important; transition: none !important }`,
      })
      await page.evaluate(() => document.fonts.load("16px Geist", "Đà Nẵng"))
      const field = page.getByRole("combobox", { name: "City" })
      const save = async (step, height) => {
        // Past the field's and the list's last frame.
        await page.waitForTimeout(400)
        const png = await page.screenshot({ clip: { x: 0, y: 0, width, height } })
        const data = await webp(page, png)
        const target = path.join(out, `${framework}-${step}-${theme}.webp`)
        await writeFile(target, Buffer.from(data.split(",")[1], "base64"))
        console.log(target)
      }
      // Room under the lowest box: the list's shadow reaches further down than its sides.
      const bottom = async (locator, room) => {
        const box = await locator.boundingBox()
        return Math.ceil(box.y + box.height) + room
      }

      await field.click()
      await page.keyboard.type(story.typed)
      const list = page.getByRole("listbox")
      await list.waitFor()
      assert.deepEqual(await page.getByRole("option").allInnerTexts(), story.listed)
      assert.deepEqual(await fontsOf(page, '[role="option"]'), ["Geist"])
      await page.mouse.move(width * 2, 400)
      await save("typed", await bottom(page.locator('[data-slot="combobox-content"]'), story.below))

      await page.keyboard.press("Enter")
      await list.waitFor({ state: "detached" })
      assert.equal(await field.inputValue(), story.picked)
      await save("picked", await bottom(field, story.padding))
      assert.deepEqual(errors, [])
      await page.context().close()
    }
  }
} finally {
  await stop()
}
