import type * as React from "react"
import { describe, test } from "vitest"

import { Button as ReactButton } from "@/registry/werewolf/ui/button"
import { Checklist as ReactChecklist } from "@/registry/werewolf/ui/checklist"
import { Button } from "@/registry/werewolf/angular/ui/button"
import { Checklist } from "@/registry/werewolf/angular/ui/checklist"
import { sameAsReact } from "./helpers/from-react"
import { expectParity, ng } from "./helpers/parity"

const items = [
  { id: "profile", label: "Add a profile photo", description: "People recognize you faster." },
  { id: "invite", label: "Invite your team" },
  { id: "billing", label: "Set up billing", disabled: true },
]

describe("Checklist", () => {
  test("tasks with checkboxes, progress and a description match React", async () => {
    const props = { title: "Get started", description: "Three steps to set up your workspace.", items, defaultValue: ["invite"] }
    await sameAsReact(<ReactChecklist {...props} />)
  })

  test("read only, with status icons, no progress and another heading level, matches React", async () => {
    const props = { title: "Setup", items, value: ["profile"], readOnly: true, showProgress: false, headingLevel: 2, labels: { done: "xong", notDone: "chưa xong" } } as const
    await sameAsReact(<ReactChecklist {...props} />)
  })

  test("an action shows on tasks that are not done, and a class merges", async () => {
    const withAction = (action: React.ReactNode) => items.map((item) => (item.id === "invite" ? { ...item, action } : item))
    const progressText = (done: number, total: number) => `${done}/${total}`
    await expectParity(
      <ReactChecklist title="Setup" items={withAction(<ReactButton size="sm">Invite</ReactButton>)} defaultValue={["profile"]} className="max-w-md" progressText={progressText} />,
      ng([Button, Checklist], '<ww-checklist title="Setup" [items]="items" [value]="done" class="max-w-md" [progressText]="progressText"><ng-template #action let-item><button wwButton size="sm">{{ item.action }}</button></ng-template></ww-checklist>', { items: withAction("Invite"), done: ["profile"], progressText }),
    )
  })
})
