import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const output = await mkdtemp(join(tmpdir(), 'werewolf-preview-evidence-'))
  const baseUrl = process.env.WEREWOLF_DOCS_URL ?? 'http://localhost:3100'
  const parts = [['context-menu', 'context-menu-trigger'], ['hover-card', 'hover-card-trigger'], ['bottom-nav', 'bottom-nav'], ['scroll-area', 'scroll-area-viewport']]
  const preview = () => page.locator('section[aria-labelledby="preview"]')
  async function open(name, lang = 'en') {
    await page.goto(`${baseUrl}/${lang}/components/${name}`)
    await preview().waitFor()
  }
  async function choose(name, value) {
    await preview().getByRole('combobox', { name, exact: true }).click()
    await page.getByRole('option', { name: value, exact: true }).click()
  }
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 })
    for (const lang of ['en', 'vi']) {
      for (const [name, slot] of parts) {
        await open(name, lang)
        assert(await preview().locator(`[data-slot="${slot}"]`).isVisible(), `${name} ${lang} ${width}`)
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `page overflow ${name} ${lang} ${width}`)
      }
      await page.goto(`${baseUrl}/${lang}/components`)
      for (const [name, slot] of parts) {
        const card = page.locator('article').filter({ has: page.locator(`h3 a[href$="/components/${name}"]`) })
        const part = card.locator(`[data-preview] [data-slot="${slot}"]`)
        await part.scrollIntoViewIfNeeded()
        assert(await part.isVisible(), `card ${name} ${lang} ${width}`)
        if (name === 'bottom-nav') assert.equal(await part.evaluate(node => getComputedStyle(node).position), 'relative')
      }
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 })
  await open('context-menu')
  const trigger = () => preview().locator('[data-slot="context-menu-trigger"]')
  await trigger().click({ button: 'right' })
  await page.getByRole('menu', { name: 'File actions' }).waitFor()
  await page.screenshot({ path: `${output}/context-menu.png` })
  await page.keyboard.press('Escape')
  await page.getByRole('menu', { name: 'File actions' }).waitFor({ state: 'hidden' })
  assert(await trigger().evaluate(node => node === document.activeElement))
  await trigger().press('Shift+F10')
  await page.getByRole('menuitem', { name: 'Rename' }).click()
  await choose('items', 'Checkbox items')
  await trigger().click({ button: 'right' })
  await page.getByRole('menuitemcheckbox', { name: 'Pin to top' }).click()
  await trigger().click({ button: 'right' })
  assert.equal(await page.getByRole('menuitemcheckbox', { name: 'Pin to top' }).getAttribute('aria-checked'), 'true')
  await page.keyboard.press('Escape')
  await choose('items', 'Radio items')
  await trigger().click({ button: 'right' })
  await page.getByRole('menuitemradio', { name: 'Date', exact: true }).click()
  await trigger().click({ button: 'right' })
  assert.equal(await page.getByRole('menuitemradio', { name: 'Date', exact: true }).getAttribute('aria-checked'), 'true')
  await page.keyboard.press('Escape')
  await open('hover-card')
  const link = preview().locator('[data-slot="hover-card-trigger"]')
  await link.hover()
  const card = page.locator('[data-slot="hover-card-content"]')
  await card.waitFor()
  await card.hover()
  await page.waitForTimeout(650)
  assert(await card.isVisible())
  await page.screenshot({ path: `${output}/hover-card.png` })
  await page.keyboard.press('Escape')
  await card.waitFor({ state: 'hidden' })
  await open('bottom-nav')
  await preview().getByRole('link', { name: 'Inbox, 3 new' }).click()
  assert.equal(await preview().getByRole('link', { name: 'Inbox, 3 new' }).getAttribute('aria-current'), 'page')
  await choose('destinations', '5 destinations')
  assert.equal(await preview().locator('[data-slot="bottom-nav-item"]').count(), 5)
  await page.screenshot({ path: `${output}/bottom-nav.png` })
  await open('scroll-area')
  for (const orientation of ['vertical', 'horizontal', 'both']) {
    if (orientation !== 'vertical') await choose('orientation', orientation)
    const dimensions = await preview().locator('[data-slot="scroll-area-viewport"]').evaluate(node => {
      node.scrollTop = 80; node.scrollLeft = 80
      return { x: node.scrollLeft, y: node.scrollTop, width: node.clientWidth, height: node.clientHeight }
    })
    assert(dimensions.height > 0 && dimensions.width > 0)
    if (orientation !== 'horizontal') assert(dimensions.y > 0, `y ${orientation}`)
    if (orientation !== 'vertical') assert(dimensions.x > 0, `x ${orientation}`)
  }
  await page.screenshot({ path: `${output}/scroll-area.png` })
  const reserved = page.locator('[data-slot="scroll-area"]').filter({ has: page.locator('[data-type="always"]') }).last()
  const maxHeight = await reserved.evaluate(root => {
    const viewport = root.firstElementChild
    viewport.scrollTop = 80
    return { root: root.clientHeight, viewport: viewport.clientHeight, scroll: viewport.scrollHeight, top: viewport.scrollTop }
  })
  assert(maxHeight.viewport <= maxHeight.root, JSON.stringify(maxHeight))
  assert(maxHeight.top > 0, 'a max-height-only ScrollArea must scroll')
  const shortContent = await reserved.evaluate(root => {
    const viewport = root.firstElementChild
    viewport.replaceChildren(document.createTextNode('One project'))
    return { root: root.clientHeight, viewport: viewport.clientHeight, scroll: viewport.scrollHeight }
  })
  assert(shortContent.root < maxHeight.root, 'max-height must allow short content to shrink')
  assert.equal(shortContent.viewport, shortContent.scroll)

  assert.deepEqual(errors, [])
  console.log(JSON.stringify({ result: 'PASS', pages: 16, indexChecks: 16, interactions: ['right click', 'keyboard context menu', 'focus restoration', 'checkbox state', 'radio state', 'hover bridge', 'Escape', 'navigation selection', 'five destinations', 'three scroll axes', 'max-height scrolling', 'short content sizing'], scrollArea: { maxHeight, shortContent }, screenshots: output, errors }, null, 2))
} finally {
  await browser.close()
}
