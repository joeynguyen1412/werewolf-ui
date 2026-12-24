import { flushSync } from "svelte"
import { expect, test } from "vitest"

import { mountSvelte, sv, ui } from "./helpers/parity"

const wait = () => new Promise((resolve) => setTimeout(resolve, 20))
const move = async (host: HTMLElement) => {
  host.querySelector<HTMLButtonElement>("#move")!.click()
  flushSync()
  await wait()
  flushSync()
}

test("a grouped List draws no line above the first row after a row is added in front or moved", async () => {
  const { host, destroy } = await mountSvelte(
    sv(
      ui("list", "List", "ListItem"),
      `<List label="x">{#each items as item (item)}<ListItem title={item} />{/each}</List><button id="move" onclick={() => (items = steps.shift())}>move</button>`,
      `let items = $state(["a", "b"]); const steps = [["new", "a", "b"], ["b", "new", "a"]]`,
    ),
  )
  const lines = () => [...host.querySelectorAll('[data-slot="list-row"]')].map((row) => row.querySelectorAll('[data-slot="separator"]').length)
  expect(lines()).toEqual([0, 1])
  await move(host)
  expect(lines()).toEqual([0, 1, 1])
  await move(host)
  expect(lines()).toEqual([0, 1, 1])
  destroy()
})

test("a Timeline draws no connector after its last item once items change places", async () => {
  const { host, destroy } = await mountSvelte(
    sv(
      ui("timeline", "Timeline", "TimelineItem"),
      `<Timeline>{#each items as item (item)}<TimelineItem title={item} />{/each}</Timeline><button id="move" onclick={() => (items = ["c", "a", "b"])}>move</button>`,
      `let items = $state(["a", "b", "c"])`,
    ),
  )
  const connectors = () => [...host.querySelectorAll('[data-slot="timeline-item"]')].map((item) => item.querySelectorAll('[data-slot="timeline-connector"]').length)
  expect(connectors()).toEqual([1, 1, 0])
  await move(host)
  expect(connectors()).toEqual([1, 1, 0])
  destroy()
})
