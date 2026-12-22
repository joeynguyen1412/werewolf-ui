// @vitest-environment jsdom
import { act, useState } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import { MarkSwap } from "@/registry/werewolf/lib/mark-swap"
import { Checklist } from "@/registry/werewolf/ui/checklist"
import { Composer } from "@/registry/werewolf/ui/composer"
import { FileUpload, type FileUploadItem } from "@/registry/werewolf/ui/file-upload"
import { Input } from "@/registry/werewolf/ui/input"
import { MessageBubble } from "@/registry/werewolf/ui/message-bubble"
import { TableHead } from "@/registry/werewolf/ui/table"
import { ToolCall } from "@/registry/werewolf/ui/tool-call"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root
beforeEach(() => {
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})
afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
})

const render = (node: React.ReactNode) => act(async () => root.render(node))
const slot = (name: string) => container.querySelector<HTMLElement>(`[data-slot="${name}"]`)
const marks = () => [...container.querySelectorAll<HTMLElement>('[data-slot="mark"]')]
const current = () => marks().filter((mark) => mark.hasAttribute("data-current"))

describe("MarkSwap", () => {
  test("renders one mark, then keeps the old one hidden in the same cell", async () => {
    await render(<MarkSwap mark="a">A</MarkSwap>)
    expect(marks()).toHaveLength(1)
    expect(marks()[0].hasAttribute("data-initial")).toBe(true)
    const first = marks()[0]
    await render(<MarkSwap mark="b">B</MarkSwap>)
    expect(marks().map((mark) => mark.textContent)).toEqual(["A", "B"])
    expect(marks()[0]).toBe(first)
    expect(first.getAttribute("aria-hidden")).toBe("true")
    expect(first.hasAttribute("inert")).toBe(true)
    expect(marks()[1].hasAttribute("data-initial")).toBe(false)
    expect(marks()[1].hasAttribute("aria-hidden")).toBe(false)
  })

  test("a quick return reuses the mounted mark, and a hidden mark keeps what it last showed", async () => {
    await render(<MarkSwap mark="a">A1</MarkSwap>)
    await render(<MarkSwap mark="a">A2</MarkSwap>)
    const first = marks()[0]
    await render(<MarkSwap mark="b">B</MarkSwap>)
    expect(first.textContent).toBe("A2")
    await render(<MarkSwap mark="a">A3</MarkSwap>)
    expect(marks()).toHaveLength(2)
    expect(current()).toEqual([first])
    expect(first.textContent).toBe("A3")
  })
})

describe("status marks", () => {
  test("ToolCall: the spinner gives way to the check in one cell, and the state is said once", async () => {
    await render(<ToolCall title="Search" status="running" />)
    await render(<ToolCall title="Search" status="success" />)
    expect(marks()).toHaveLength(2)
    expect(current()[0].querySelector(".tabler-icon-circle-check")).not.toBeNull()
    const words = [...slot("tool-call-status")!.children].filter((child) => child.className === "sr-only")
    expect(words.map((word) => word.textContent)).toEqual(["Completed"])
  })

  test("MessageBubble: delivered and read share one mark; failed swaps it and shows its words", async () => {
    const bubble = (status: "sent" | "delivered" | "read" | "failed") => <MessageBubble status={status}>Hi</MessageBubble>
    await render(bubble("sent"))
    await render(bubble("delivered"))
    const checks = current()[0]
    await render(bubble("read"))
    expect(current()).toEqual([checks])
    await render(bubble("failed"))
    expect(current()[0]).not.toBe(checks)
    const words = slot("message-bubble-status")!.lastElementChild!
    expect(words.textContent).toBe("Not sent")
    expect(words.hasAttribute("data-initial")).toBe(false)
  })

  test("TableHead and a read-only Checklist swap their icon in place", async () => {
    const table = (direction: "none" | "ascending") => (
      <table>
        <thead>
          <tr>
            <TableHead sortDirection={direction} onSort={() => {}}>
              Name
            </TableHead>
          </tr>
        </thead>
      </table>
    )
    await render(table("none"))
    await render(table("ascending"))
    expect(marks()).toHaveLength(2)
    expect(current()[0].querySelector(".tabler-icon-chevron-up")).not.toBeNull()

    const list = (value: string[]) => <Checklist title="Setup" readOnly items={[{ id: "a", label: "A" }]} value={value} />
    await render(list([]))
    await render(list(["a"]))
    expect(marks()).toHaveLength(2)
    expect(current()[0].querySelector(".tabler-icon-circle-check-filled")).not.toBeNull()
  })

  test("FileUpload: the progress gives way to the size, and the check has its place before it shows", async () => {
    const upload = (item: Partial<FileUploadItem>) => (
      <FileUpload
        aria-label="Files"
        value={[
          {
            id: "a",
            name: "report.pdf",
            size: 1024,
            ...item,
          } as FileUploadItem,
        ]}
        onValueChange={() => {}}
      />
    )
    await render(upload({ status: "uploading", progress: 40 }))
    expect(slot("file-upload-done-slot")).not.toBeNull()
    expect(slot("file-upload-done")).toBeNull()
    await render(upload({ status: "done" }))
    expect(marks()).toHaveLength(2)
    expect(current()[0].contains(slot("file-upload-meta"))).toBe(true)
    expect(marks()[0].hasAttribute("inert")).toBe(true)
    expect(slot("file-upload-done")!.hasAttribute("data-initial")).toBe(false)
  })
})

describe("Composer", () => {
  test("Send and Stop are one button: focus stays, and stopping never sends", async () => {
    const sent: string[] = []
    function Chat() {
      const [pending, setPending] = useState(false)
      return (
        <Composer
          label="Message"
          value="Hi"
          pending={pending}
          onSubmit={(text) => {
            sent.push(text)
            setPending(true)
          }}
          onStop={() => setPending(false)}
        />
      )
    }
    await render(<Chat />)
    const button = container.querySelector<HTMLButtonElement>('button[aria-label="Send"]')!
    await act(async () => button.click())
    expect(sent).toEqual(["Hi"])
    expect(button.getAttribute("aria-label")).toBe("Stop")
    expect(button.type).toBe("button")
    button.focus()
    // Without act the update runs before the click's default action, as in a browser.
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false
    button.click()
    await new Promise((resolve) => setTimeout(resolve, 0))
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    expect(sent).toEqual(["Hi"])
    expect(button.getAttribute("aria-label")).toBe("Send")
    expect(document.activeElement).toBe(button)
  })
})

describe("Input", () => {
  test("the clear button holds its space while the field is empty, out of reach", async () => {
    await render(<Input clearable aria-label="Search" />)
    expect(slot("input-clear-slot")!.hasAttribute("inert")).toBe(true)
    await render(<Input key="filled" clearable aria-label="Search" defaultValue="wolf" />)
    expect(slot("input-clear-slot")!.hasAttribute("inert")).toBe(false)
  })

  test("a spinner fades in only when loading starts later", async () => {
    await render(<Input aria-label="Name" loading />)
    expect(slot("input-spinner")!.hasAttribute("data-initial")).toBe(true)
    await render(<Input aria-label="Name" loading={false} clearable />)
    await render(<Input aria-label="Name" loading clearable />)
    expect(slot("input-spinner")!.hasAttribute("data-initial")).toBe(false)
  })
})
