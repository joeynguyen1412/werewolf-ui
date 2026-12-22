import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { Button as ReactButton } from "@/registry/werewolf/ui/button"
import { Checklist as ReactChecklist } from "@/registry/werewolf/ui/checklist"
import { expectParity, mountSvelte, sv, svelteHtml, ui } from "./helpers/parity"

const items = [
  { id: "profile", label: "Add a profile photo", description: "People recognize you faster." },
  { id: "invite", label: "Invite your team" },
  { id: "billing", label: "Set up billing", disabled: true },
]
const checklist = sv(ui("checklist", "Checklist"), "<Checklist {...p} />", "let p = $props()")

describe("Checklist", () => {
  test("tasks with checkboxes, progress and a description match React", async () => {
    const props = { title: "Get started", description: "Three steps to set up your workspace.", items, defaultValue: ["invite"] }
    await expectParity(<ReactChecklist {...props} />, checklist, { props })
  })

  test("read only, with status icons, no progress and another heading level, matches React", async () => {
    const props = { title: "Setup", items, value: ["profile"], readOnly: true, showProgress: false, headingLevel: 2, labels: { done: "xong", notDone: "chưa xong" } } as const
    await expectParity(<ReactChecklist {...props} />, checklist, { props })
  })

  test("an action shows on tasks that are not done, and a class merges", async () => {
    const withAction = items.map((item) => (item.id === "invite" ? { ...item, action: <ReactButton size="sm">Invite</ReactButton> } : item))
    await expectParity(
      <ReactChecklist title="Setup" items={withAction} defaultValue={["profile"]} className="max-w-md" progressText={(d, t) => `${d}/${t}`} />,
      sv(
        [ui("checklist", "Checklist"), ui("button", "Button")],
        `{#snippet invite()}<Button size="sm">Invite</Button>{/snippet}
<Checklist title="Setup" items={p.items.map((item) => (item.id === "invite" ? { ...item, action: invite } : item))} defaultValue={["profile"]} class="max-w-md" progressText={(d, t) => \`\${d}/\${t}\`} />`,
        "let p = $props()",
      ),
      { props: { items } },
    )
  })

  test("a title snippet and the read-only mark that follows the value", async () => {
    const html = await svelteHtml(sv(ui("checklist", "Checklist"), `<Checklist items={[]} readOnly>{#snippet title()}<b>Setup</b>{/snippet}</Checklist>`))
    expect(html).toContain("<b>Setup</b>")
    const { host, destroy } = await mountSvelte(
      sv(ui("checklist", "Checklist"), `<Checklist title="Setup" items={p.items} value={done} readOnly /><button id="tick" onclick={() => (done = ["profile"])}>tick</button>`, "let p = $props()\nlet done = $state<string[]>([])"),
      { items },
    )
    const control = () => host.querySelector('[data-slot="checklist-control"]')!
    expect(control().querySelectorAll('[data-slot="mark"]').length).toBe(1)
    host.querySelector<HTMLButtonElement>("#tick")!.click()
    flushSync()
    const marks = control().querySelectorAll('[data-slot="mark"]')
    expect(marks.length).toBe(2)
    expect(marks[0].querySelector("svg")!.getAttribute("class")).toContain("circle-dashed")
    expect(marks[1].hasAttribute("data-current")).toBe(true)
    expect(marks[1].querySelector("svg")!.getAttribute("class")).toContain("circle-check-filled")
    destroy()
  })

  test("ticking a task gives the value in item order", async () => {
    const changes: string[][] = []
    const { host, destroy } = await mountSvelte(checklist, { title: "Setup", items, defaultValue: ["invite"], onValueChange: (v: string[]) => changes.push(v) })
    host.querySelectorAll<HTMLButtonElement>('[role="checkbox"]')[0].click()
    flushSync()
    expect(changes.at(-1)).toEqual(["profile", "invite"])
    expect(host.querySelector('[data-slot="checklist-item"]')!.getAttribute("data-completed")).toBe("true")
    expect(host.textContent).toContain("2 of 3 done")
    destroy()
  })
})
