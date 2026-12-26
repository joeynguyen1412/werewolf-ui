// A DropdownMenu, its submenu and a ContextMenu in a Dialog, Sheet, AlertDialog and on the page. Escape, presses
// outside, items and the app itself close the layers. After each the page has to be usable again. jsdom shows neither
// the two layer stacks sharing one key nor body pointer-events as a person meets it, so this runs in Chromium.
// The `state` lines are not asserted: compare them between two runs to see what a change altered.
import assert from "node:assert/strict"
import { start, why } from "../browser.mjs"

// `node menu-dialog.mjs vue "Tab leaves"` runs one framework, and only the checks with those words in their name.
// WW_CONCURRENCY runs that many checks at a time, each in a browser context of its own.
const [only, words = ""] = process.argv.slice(2)
const concurrency = Number(process.env.WW_CONCURRENCY) || 1
const files = ["menu-dialog.tsx", "menu-dialog.vue", "menu-dialog.svelte"].filter(file => !only || file.endsWith(only === "react" ? "tsx" : only))
const browser = await start()
const queue = []
let failed = 0
let checks = 0

function run(file, props, name, steps, view) {
  if (name.includes(words)) queue.push(() => check(file, props, name, steps, view))
}

async function check(file, props, name, steps, view) {
  const { page, errors } = await browser.scene(file, { props, view })
  page.setDefaultTimeout(5_000)
  const settle = () => page.waitForTimeout(450)
  const state = () =>
    page.evaluate(() => {
      const active = document.activeElement
      return {
        menus: document.querySelectorAll('[role="menu"]').length,
        dialogs: document.querySelectorAll('[role="dialog"], [role="alertdialog"]').length,
        focus: !active || active === document.body ? "body" : (active.getAttribute("aria-label") ?? active.textContent).trim().slice(0, 12),
        pointer: getComputedStyle(document.body).pointerEvents,
      }
    })
  const app = {
    page,
    state,
    layer: props.layer ?? "Dialog",
    async press(key) {
      await page.keyboard.press(key)
      await settle()
    },
    async openLayer() {
      if (this.layer !== "page") await page.getByRole("button", { name: "Open layer" }).click()
      await settle()
    },
    // A finger on the control's place, which reaches whatever is on top there. `held` keeps it down, and `swipe` moves it
    // before it lifts.
    async touch(locator, { held = 60, swipe = false } = {}) {
      const box = await locator.boundingBox()
      const x = box.x + box.width / 2
      const y = box.y + box.height / 2
      const cdp = await page.context().newCDPSession(page)
      const send = (type, dy) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: dy === undefined ? [] : [{ x, y: y + dy }] })
      await send("touchStart", 0)
      if (swipe) for (const dy of [30, 60, 90, 120]) await send("touchMove", dy)
      else await page.waitForTimeout(held)
      await send("touchEnd")
      await cdp.detach()
      await settle()
    },
    async openMenu(kind) {
      if (kind === "Menu") await page.getByRole("button", { name: "Menu" }).click()
      else await page.locator('[data-slot="context-menu-trigger"]').click({ button: "right" })
      await settle()
    },
    item: name => page.getByRole("menuitem", { name }),
    async call(method, value) {
      await page.evaluate(([method, value]) => window.app[method](value), [method, value])
      await settle()
    },
    // A click at the control's place, which lands on whatever is on top there.
    async clickAt(locator) {
      const box = await locator.boundingBox()
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
      await settle()
    },
    clicks: () => page.getByTestId("clicks").textContent().then(Number),
    // A mouse or a pen, one event at a time. `from` and `to` are a control or a point, and `down` runs while it is held.
    async point(from, { to = from, button = "left", pen = false, down, rest = 450 } = {}) {
      const at = async target => {
        if (Array.isArray(target)) return { x: target[0], y: target[1] }
        const box = await target.boundingBox()
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      }
      const [start, end] = [await at(from), await at(to)]
      const cdp = await page.context().newCDPSession(page)
      const send = (type, point, held) => cdp.send("Input.dispatchMouseEvent", { type, ...point, button, buttons: held ? { left: 1, right: 2, middle: 4 }[button] : 0, clickCount: 1, pointerType: pen ? "pen" : "mouse" })
      await send("mouseMoved", start)
      await send("mousePressed", start, true)
      if (down) {
        await page.waitForTimeout(150)
        await down()
      }
      if (to !== from) await send("mouseMoved", end, true)
      await send("mouseReleased", end)
      await cdp.detach()
      await page.waitForTimeout(rest)
    },
    // Forgets what was heard so far, and listens on the control for what a press would bring it.
    async listen(locator) {
      await locator.evaluate(node => {
        window.calls.length = 0
        window.heard = []
        for (const type of ["pointerdown", "mousedown", "click", "auxclick", "dragstart"]) node.addEventListener(type, () => window.heard.push(type))
        document.addEventListener("selectstart", () => window.heard.push("selectstart"))
      })
    },
    heard: () => page.evaluate(() => window.heard),
    calls: () => page.evaluate(() => window.calls),
    async expect(label, expected) {
      const actual = await state()
      for (const [key, value] of Object.entries(expected)) assert.deepEqual(actual[key], value, `${label}: ${key} in ${JSON.stringify(actual)}`)
    },
    // Menu closed, layer still open: its own controls work and keep the focus order.
    async layerUsable(label) {
      if (this.layer === "page") return this.free(label)
      await this.expect(label, { menus: 0, dialogs: 1 })
      const inside = page.getByRole("button", { name: "Inside", includeHidden: true })
      assert.equal(await inside.evaluate(node => Boolean(node.closest('[inert], [aria-hidden="true"]'))), false, `${label}: the layer is hidden`)
      const before = await this.clicks()
      await this.clickAt(inside)
      assert.equal(await this.clicks(), before + 1, `${label}: a button in the layer did not react`)
    },
    // Everything closed: the page takes a click and scrolls, and nothing on it stays hidden.
    async free(label) {
      await this.expect(label, { menus: 0, dialogs: 0, pointer: "auto" })
      const button = page.getByTestId("page")
      assert.equal(await button.evaluate(node => Boolean(node.closest('[inert], [aria-hidden="true"]'))), false, `${label}: the page is hidden`)
      await page.evaluate(() => scrollTo(0, 0))
      const before = await this.clicks()
      await this.clickAt(button)
      assert.equal(await this.clicks(), before + 1, `${label}: the page button did not react`)
      await page.mouse.move(600, 400)
      await page.mouse.wheel(0, 200)
      await settle()
      assert.ok(await page.evaluate(() => scrollY > 0), `${label}: the page does not scroll`)
    },
  }
  checks += 1
  try {
    await steps(app)
    // The layers that have no description warn about it.
    assert.deepEqual(errors.filter(error => !/aria-describedby|Description/.test(error)), [])
  } catch (error) {
    failed += 1
    console.log(`FAIL ${name}: ${why(error).split("\n")[0]}`)
  }
  await page.context().close()
}

const note = async (name, app) => console.log(`state ${name}: ${JSON.stringify(await app.state())}`)

try {
  for (const file of files) {
    for (const layer of ["page", "Dialog", "Sheet", "AlertDialog"]) {
      for (const kind of ["Menu", "Area"]) {
        const inLayer = layer !== "page"
        const open = async app => {
          await app.openLayer()
          await app.openMenu(kind)
        }
        const each = (label, steps, extra = {}) => {
          const name = `${file.split(".")[1]} ${layer} ${kind === "Menu" ? "DropdownMenu" : "ContextMenu"}${extra.nonModal ? " non-modal" : ""}, ${label}`
          return run(file, { layer, ...extra }, name, app => steps(app, name), extra.view)
        }

        for (const nonModal of [false, true]) {
          await each("Escape", async (app, name) => {
            await open(app)
            await app.press("Escape")
            await note(`${name} 1`, app)
            await app.expect("first Escape", { menus: 0, dialogs: inLayer ? 1 : 0, focus: kind })
            await app.layerUsable("first Escape")
            if (!inLayer) return
            await app.press("Escape")
            await app.free("second Escape")
          }, { nonModal })
        }
        await each("submenu", async (app, name) => {
          await open(app)
          await app.press("ArrowDown")
          await app.press("ArrowDown")
          await app.press("ArrowRight")
          await app.expect("ArrowRight", { menus: 2, focus: "Deep" })
          await app.press("ArrowLeft")
          await app.expect("ArrowLeft", { menus: 1, focus: "More", dialogs: inLayer ? 1 : 0 })
          await app.press("ArrowRight")
          await app.press("Escape")
          await note(`${name} Escape`, app)
          await app.expect("Escape in the submenu", { dialogs: inLayer ? 1 : 0 })
          // As outside a layer, however many menus one Escape closes there.
          for (let presses = 0; presses < 2 && (await app.state()).menus; presses++) await app.press("Escape")
          await app.layerUsable("menus closed")
          if (!inLayer) return
          await app.press("Escape")
          await app.free("last Escape")
        })
        for (const nonModal of [false, true]) {
          await each("press outside", async (app, name) => {
            await open(app)
            const target = inLayer ? app.page.getByRole("heading", { name: "First", includeHidden: true }) : app.page.locator("output")
            await app.clickAt(target)
            await note(`${name} on the ${inLayer ? "title" : "page"}`, app)
            if (inLayer) {
              await open({ ...app, openLayer: async () => {}, openMenu: app.openMenu.bind(app) }).catch(() => {})
              await app.page.mouse.click(5, 790)
              await app.page.waitForTimeout(450)
              await note(`${name} on the scrim`, app)
              for (let presses = 0; presses < 3 && (await app.state()).dialogs + (await app.state()).menus; presses++) await app.press("Escape")
            }
            await app.free("after")
          }, { nonModal })
        }
        // A finger outside a modal menu closes it and nothing else: its click must not reach what was behind the menu.
        for (const [gesture, how] of [["a tap", {}], ["a long press", { held: 900 }], ["a swipe", { swipe: true }]]) {
          await each(`${gesture} behind the menu presses nothing`, async app => {
            await open(app)
            const behind = app.page.getByRole("button", { name: inLayer ? "Inside" : "Page button", includeHidden: true })
            const before = await app.clicks()
            await app.touch(behind, how)
            // A touch that ends in no click closes a React menu a moment after the finger lifts.
            await app.page.waitForTimeout(500)
            assert.equal(await app.clicks(), before, `${gesture}: the button behind the menu was pressed`)
            // In Vue and Svelte a swipe leaves the menu open, so only React is asked to have closed it.
            if (how.swipe && !file.endsWith(".tsx")) return
            await app.expect(gesture, { menus: 0, dialogs: inLayer ? 1 : 0, ...(gesture === "a tap" && { focus: kind }) })
            await app.touch(behind)
            assert.equal(await app.clicks(), before + 1, `${gesture}: the next tap did not press the button`)
          }, { view: "phone" })
        }
        await each("a tap on the trigger closes the menu", async app => {
          await open(app)
          const trigger = kind === "Menu" ? app.page.getByRole("button", { name: "Menu", includeHidden: true }) : app.page.locator('[data-slot="context-menu-trigger"]')
          await app.touch(trigger)
          await app.expect("tap on the trigger", { menus: 0, dialogs: inLayer ? 1 : 0 })
          if (kind === "Menu") {
            // The trigger closed it itself, so in a layer the app hears of it once, and of no press outside. On the page
            // the primitive reports the tap as one outside, too.
            if (file.endsWith(".svelte")) assert.deepEqual(await app.page.evaluate(() => window.calls), inLayer ? [true, false] : [true, "outside", false], "what the app heard")
            await app.touch(trigger)
            await app.expect("a second tap", { menus: 1 })
            await app.touch(trigger)
          }
          await app.layerUsable("closed")
        }, { view: "phone" })
        // Only the Svelte scene can keep its menu open. Two taps, the second still down when the first one's timer runs
        // out: neither may get through to the button.
        if (inLayer && kind === "Menu" && file.endsWith(".svelte")) {
          await each("a second tap behind a menu the app keeps open presses nothing", async app => {
            await open(app)
            const box = await app.page.getByRole("button", { name: "Inside", includeHidden: true }).boundingBox()
            const cdp = await app.page.context().newCDPSession(app.page)
            const before = await app.clicks()
            for (const held of [120, 300]) {
              await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }] })
              await app.page.waitForTimeout(held)
              await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
              await app.page.waitForTimeout(200)
            }
            await app.page.waitForTimeout(500)
            assert.equal(await app.clicks(), before, "a tap got through")
            await app.expect("after the taps", { menus: 1 })
          }, { view: "phone", keep: true })
        }
        // An id the app sets may be one no selector can hold, such as a number. Only the Svelte scene takes one.
        if (inLayer && kind === "Menu" && file.endsWith(".svelte")) {
          await each("a tap behind a menu with the app's own id presses nothing", async app => {
            await open(app)
            const before = await app.clicks()
            await app.touch(app.page.getByRole("button", { name: "Inside", includeHidden: true }))
            assert.equal(await app.clicks(), before, "the tap got through")
            await app.expect("tap", { menus: 0, dialogs: 1 })
          }, { view: "phone", menuId: "1" })
        }
        if (inLayer) {
          // A modal menu owns the press: inside the layer or outside it, only the menu closes.
          for (const where of ["inside the layer", "outside the layer"]) {
            await each(`a press ${where} closes only the menu`, async app => {
              await open(app)
              if (where === "inside the layer") await app.clickAt(app.page.getByRole("heading", { name: "First", includeHidden: true }))
              else {
                await app.page.mouse.click(5, 790)
                await app.page.waitForTimeout(450)
              }
              await app.layerUsable(where)
              await app.press("Escape")
              await app.free("Escape")
            })
          }
          for (const nonModal of [false, true]) {
            await each("the keyboard reaches the items", async app => {
              await open(app)
              if (kind === "Area") await app.press("ArrowDown")
              else {
                await app.press("Escape")
                await app.press("ArrowDown")
              }
              await app.expect("open", { menus: 1, focus: "One" })
              await app.press("ArrowDown")
              await app.expect("ArrowDown", { focus: "More" })
              await app.press("ArrowRight")
              await app.expect("ArrowRight", { menus: 2, focus: "Deep" })
              await app.press("ArrowLeft")
              await app.press("ArrowUp")
              await app.press("Enter")
              await app.layerUsable("Enter")
            }, { nonModal })
          }
          // Where Tab goes from a menu that lets it go: on from the trigger, so it stays in the layer. A ContextMenu has no
          // control to go on from, so only the layer is asserted there.
          for (const [key, next] of [["Tab", "Area"], ["Shift+Tab", "Inside"]]) {
            for (const from of ["menu", "submenu"]) {
              await each(`${key} leaves the ${from} and stays in the layer`, async app => {
                await open(app)
                await app.press("ArrowDown")
                if (from === "submenu") {
                  await app.press("ArrowDown")
                  await app.press("ArrowRight")
                  await app.expect("ArrowRight", { menus: 2 })
                }
                await app.press(key)
                await note(key, app)
                await app.expect(key, { menus: 0, dialogs: 1, ...(kind === "Menu" && { focus: next }) })
                assert.equal(await app.page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"], [role="alertdialog"]'))), true, `${key}: focus left the layer`)
              }, { nonModal: true })
            }
          }
        }
        // The same for a mouse and a pen, which close a modal menu at the press.
        if (inLayer) {
          const inside = app => app.page.getByRole("button", { name: "Inside", includeHidden: true })
          const area = app => app.page.locator('[data-slot="context-menu-trigger"]')
          for (const pen of [false, true]) {
            const pointer = pen ? "pen" : "mouse"
            for (const button of ["left", "middle", "right"]) {
              for (const where of ["behind the menu", "on the overlay"]) {
                await each(`a ${pointer} ${button} press ${where} closes only the menu`, async app => {
                  await open(app)
                  const target = where === "on the overlay" ? [5, 700] : inside(app)
                  await app.listen(inside(app))
                  const before = await app.clicks()
                  const closed = async label => {
                    // A menu on its way out is still drawn, so only an open one counts.
                    assert.equal(await app.page.locator('[role="menu"]:not([data-state="closed"])').count(), 0, `${label}: the menu is open`)
                    await app.expect(label, { dialogs: 1 })
                    assert.deepEqual(await app.calls(), ["outside", false], `${label}: what the app heard`)
                  }
                  await app.point(target, { button, pen, down: () => closed("at the press") })
                  await closed("after the release")
                  await app.expect("after the release", { menus: 0 })
                  // A right press leaves a DropdownMenu's focus where it is, and a ContextMenu's goes back to its area.
                  await app.expect("focus", { focus: button === "right" && kind === "Menu" ? "body" : kind })
                  // In Vue a middle or a right press starts a selection, which selects nothing.
                  const heard = (await app.heard()).filter(type => !(file.endsWith(".vue") && type === "selectstart"))
                  assert.deepEqual(heard, [], "the control heard the press")
                  assert.equal(await app.page.evaluate(() => String(getSelection())), "", "text is selected")
                  assert.equal(await app.clicks(), before, "the button behind the menu was pressed")
                  await app.point(inside(app), { pen, rest: 60 })
                  assert.equal(await app.clicks(), before + 1, "the next click did not press the button")
                })
              }
            }
            await each(`a ${pointer} right press on the area opens the context menu there`, async app => {
              await open(app)
              await app.listen(inside(app))
              await app.point(area(app), { button: "right", pen })
              await app.expect("right press", { menus: 1, dialogs: 1 })
              assert.deepEqual(await app.calls(), ["outside", false, true], "what the app heard")
              assert.equal(await app.page.evaluate(() => Boolean(document.activeElement?.closest('[role="menu"]'))), true, "focus is not in the menu")
              await app.press("Escape")
              await app.layerUsable("Escape")
            })
            await each(`a ${pointer} drag from behind the menu selects and drags nothing`, async app => {
              await open(app)
              await app.listen(inside(app))
              const before = await app.clicks()
              await app.point(inside(app), { to: [5, 700], pen })
              await app.expect("drag", { menus: 0, dialogs: 1 })
              assert.deepEqual(await app.heard(), [], "the control heard the drag")
              assert.equal(await app.page.evaluate(() => String(getSelection())), "", "text is selected")
              await app.point(inside(app), { pen })
              assert.equal(await app.clicks(), before + 1, "the next click did not press the button")
            })
            await each(`a ${pointer} press released behind the menu presses nothing`, async app => {
              await open(app)
              const before = await app.clicks()
              await app.point([5, 700], { to: inside(app), pen })
              await app.expect("release behind", { menus: 0, dialogs: 1 })
              assert.equal(await app.clicks(), before, "the button was pressed")
              assert.equal(await app.page.evaluate(() => String(getSelection())), "", "text is selected")
              await app.layerUsable("closed")
            })
          }
          await each("two clicks behind the menu 60ms apart press the button once", async app => {
            await open(app)
            const before = await app.clicks()
            await app.point(inside(app), { rest: 60 })
            await app.point(inside(app))
            await app.expect("clicks", { menus: 0, dialogs: 1 })
            assert.equal(await app.clicks(), before + 1, "clicks")
          })
        }
        // A non-modal menu lets the press through: it closes, the app hears of it once and focus goes where the press puts it.
        for (const [gesture, how] of [["a mouse left press", {}], ["a mouse middle press", { button: "middle" }], ["a mouse right press", { button: "right" }], ["a pen press", { pen: true }], ["a tap", null]]) {
          await each(`${gesture} behind it closes it and leaves focus there`, async app => {
            await open(app)
            const name = inLayer ? "Inside" : "Page button"
            const behind = app.page.getByRole("button", { name })
            await app.listen(behind)
            const before = await app.clicks()
            if (how) await app.point(behind, how)
            else await app.touch(behind)
            await app.expect(gesture, { menus: 0, dialogs: inLayer ? 1 : 0, focus: name })
            assert.deepEqual(await app.calls(), ["outside", false], "what the app heard")
            assert.equal(await app.clicks(), before + (how?.button ? 0 : 1), "clicks")
          }, { nonModal: true, view: how ? undefined : "phone" })
        }
        // On the page a press outside closes a modal menu and gives focus back to its trigger or area, but not to a
        // DropdownMenu's trigger after a right press. The area opens its own again.
        if (!inLayer) {
          const behind = app => app.page.getByRole("button", { name: "Page button", includeHidden: true })
          const area = app => app.page.locator('[data-slot="context-menu-trigger"]')
          const openMenus = app => app.page.locator('[role="menu"]:not([data-state="closed"])').count()
          for (const pen of [false, true]) {
            const pointer = pen ? "pen" : "mouse"
            for (const button of ["left", "middle", "right"]) {
              for (const where of ["on a button", "on empty page"]) await each(`a ${pointer} ${button} press outside closes the menu, ${where}`, async app => {
                await open(app)
                await app.listen(behind(app))
                const before = await app.clicks()
                await app.point(where === "on a button" ? behind(app) : [600, 700], { button, pen, down: async () => assert.equal(await openMenus(app), 0, "the menu is open at the press") })
                await app.expect("after the release", { menus: 0, pointer: "auto" })
                assert.deepEqual(await app.calls(), ["outside", false], "what the app heard")
                await app.expect("focus", { focus: button === "right" && kind === "Menu" ? "body" : kind })
                await app.point(behind(app), { pen })
                assert.equal(await app.clicks(), before + 1, "the next click did not press the button")
                await app.expect("the next press", { focus: "Page button" })
                await app.page.getByTestId("clicks").dblclick()
                assert.notEqual(await app.page.evaluate(() => String(getSelection())), "", "text can no longer be selected")
              })
            }
            await each(`a ${pointer} right press on the area opens the context menu there`, async app => {
              await open(app)
              await app.listen(behind(app))
              for (const x of [0, 4]) {
                const box = await area(app).boundingBox()
                await app.point([box.x + box.width / 2 + x, box.y + box.height / 2], { button: "right", pen })
                assert.equal(await openMenus(app), 1, "open menus")
                assert.equal(await app.page.evaluate(() => Boolean(document.activeElement?.closest('[role="menu"]'))), true, "focus is not in the menu")
                await app.expect("right press", { pointer: "none" })
              }
              assert.deepEqual(await app.calls(), ["outside", false, true, "outside", false, true], "what the app heard")
              await app.press("Escape")
              await app.free("Escape")
            })
          }
        }
        // Only the Svelte scene can keep its menu open. The control behind gets nothing, however fast the presses come.
        if (inLayer && file.endsWith(".svelte")) {
          await each("presses behind a menu the app keeps open reach nothing", async app => {
            await open(app)
            const behind = app.page.getByRole("button", { name: "Inside", includeHidden: true })
            await app.listen(behind)
            const before = await app.clicks()
            for (const [button, pen] of [["left"], ["left"], ["right"], ["left"], ["middle"], ["left", true]]) await app.point(behind, { button, pen, rest: 60 })
            await app.expect("presses", { menus: 1 })
            assert.deepEqual(await app.heard(), [], "the control heard a press")
            assert.equal(await app.clicks(), before, "a press got through")
          }, { keep: true })
        }
        await each("an item", async app => {
          await open(app)
          await app.item("One").click()
          await app.page.waitForTimeout(450)
          await app.layerUsable("item")
          if (!inLayer) return
          await app.press("Escape")
          await app.free("Escape")
        })
        await each("an item opens a Dialog", async (app, name) => {
          await open(app)
          await app.item("Open second").click()
          await app.page.waitForTimeout(450)
          await note(name, app)
          await app.expect("item", { menus: 0, dialogs: inLayer ? 2 : 1 })
          await app.press("Escape")
          if (inLayer) {
            await app.layerUsable("first Escape")
            await app.press("Escape")
          }
          await app.free("all closed")
        })
        if (!inLayer) {
          await each("the app unmounts the menu", async app => {
            await open(app)
            await app.call("unmount")
            await app.free("unmount")
          })
          await each("the app opens a Dialog over the menu, then the route changes", async app => {
            await open(app)
            await app.call("second", true)
            await app.call("unmount")
            await app.free("closed")
          })
          for (const order of ["menu first", "Dialog first"]) {
            await each(`the app opens a Dialog over the menu, the ${order.split(" ")[0]} goes first`, async (app, name) => {
              await open(app)
              await app.call("second", true)
              await note(name, app)
              if (order === "menu first") {
                await app.call("menus", false)
                await app.call("second", false)
              } else {
                await app.call("second", false)
                for (let presses = 0; presses < 3 && (await app.state()).menus; presses++) await app.press("Escape")
              }
              await app.free("closed")
            })
          }
          continue
        }
        await each("an item closes the layer", async app => {
          await open(app)
          await app.item("Close layer").click()
          await app.page.waitForTimeout(450)
          await app.free("item")
        })
        for (const nonModal of [false, true]) {
          await each("the app closes the layer under the menu", async app => {
            await open(app)
            await app.call("open", false)
            // A menu that stays without its layer still closes on Escape.
            if ((await app.state()).menus) await app.press("Escape")
            await app.free("closed")
          }, { nonModal })
        }
        await each("the route changes under the menu", async app => {
          await open(app)
          await app.call("unmount")
          await app.free("unmount")
        })
        for (const order of [["open", "second"], ["second", "open"]]) {
          await each(`the app opens a Dialog over the menu, then closes ${order.join(" then ")}`, async (app, name) => {
            await open(app)
            await app.call("second", true)
            await note(name, app)
            for (const method of order) await app.call(method, false)
            for (let presses = 0; presses < 3 && (await app.state()).menus; presses++) await app.press("Escape")
            await app.free("closed")
          })
        }
      }
    }
  }
  // One at a time first: the server prepares each framework's packages on the first visit.
  for (const file of files) await (await browser.scene(file)).page.context().close()
  let next = 0
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (next < queue.length) await queue[next++]()
  }))
} finally {
  await browser.stop()
}
console.log(`${checks - failed} of ${checks} checks passed`)
process.exit(failed || !checks ? 1 : 0)
