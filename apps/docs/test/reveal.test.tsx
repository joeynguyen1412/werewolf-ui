// @vitest-environment jsdom
import { act, useState } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { Reveal, revealClassName, withLeaving } from "@/registry/werewolf/lib/reveal"
import { Composer } from "@/registry/werewolf/ui/composer"
import { Field, FieldControl, FieldError, FieldLabel } from "@/registry/werewolf/ui/field"
import { FileUpload, type FileUploadItem } from "@/registry/werewolf/ui/file-upload"
import { Input } from "@/registry/werewolf/ui/input"
import { Table, TableBody, TableCell, TableRow } from "@/registry/werewolf/ui/table"
import { TableRowSelect, TableSelection, TableSelectionBar } from "@/registry/werewolf/ui/table-selection"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root
beforeEach(() => {
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
  // jsdom runs no animations: say every closing Reveal has one, and end it by hand.
  const real = window.getComputedStyle.bind(window)
  vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
    const style = real(element, pseudo)
    if (!(element as HTMLElement).className?.includes?.("animate-exit-collapse")) return style
    return new Proxy(style, {
      get: (target, key) => (key === "animationName" ? "werewolf-exit-collapse" : Reflect.get(target, key)),
    })
  })
})
afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  vi.restoreAllMocks()
})

const render = (node: React.ReactNode) => act(async () => root.render(node))
const slot = (name: string) => container.querySelector<HTMLElement>(`[data-slot="${name}"]`)
const slots = (name: string) => [...container.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`)]
const click = (element: Element) => act(async () => (element as HTMLElement).click())
const end = (element: Element) => act(async () => element.dispatchEvent(new Event("animationend", { bubbles: true })))

describe("Reveal", () => {
  test("what is open at the first render shows at once; a part that arrives does not", async () => {
    expect(renderToStaticMarkup(<Reveal open>A</Reveal>)).toContain('data-initial="true"')
    expect(
      renderToStaticMarkup(
        <Reveal open arrives>
          A
        </Reveal>,
      ),
    ).not.toContain('data-initial="true"')
    expect(renderToStaticMarkup(<Reveal open={false}>A</Reveal>)).toBe("")
    expect(revealClassName).toContain("motion-safe:not-data-initial:starting:h-0")
  })

  test("closing, it keeps what it last showed out of reach, then leaves and says so once", async () => {
    const closed = vi.fn()
    const view = (open: boolean, text: string) => (
      <Reveal open={open} onClosed={closed}>
        {text}
      </Reveal>
    )
    await render(view(true, "Hello"))
    await render(view(false, ""))
    const leaving = slot("reveal")!
    expect(leaving.textContent).toBe("Hello")
    expect(leaving.hasAttribute("inert")).toBe(true)
    expect(leaving.getAttribute("aria-hidden")).toBe("true")
    expect(leaving.hasAttribute("data-settled")).toBe(false)
    expect(closed).not.toHaveBeenCalled()
    await end(leaving)
    expect(slot("reveal")).toBeNull()
    expect(closed).toHaveBeenCalledTimes(1)
  })

  test("opened again before it has left, it stays", async () => {
    await render(<Reveal open>A</Reveal>)
    const element = slot("reveal")!
    await render(<Reveal open={false}>A</Reveal>)
    await render(<Reveal open>B</Reveal>)
    await end(element)
    expect(slot("reveal")).toBe(element)
    expect(element.textContent).toBe("B")
  })

  test("it stops clipping once its opening has settled", async () => {
    await render(<Reveal open={false}>A</Reveal>)
    await render(<Reveal open>A</Reveal>)
    const element = slot("reveal")!
    expect(element.hasAttribute("data-settled")).toBe(false)
    await act(async () => element.dispatchEvent(new Event("transitionend", { bubbles: true })))
    expect(element.hasAttribute("data-settled")).toBe(true)
  })

  test("a leaving item keeps its place", () => {
    const key = (item: string) => item
    expect(withLeaving(["a", "b", "c"], ["b", "c"], key)).toEqual(["a", "b", "c"])
    expect(withLeaving(["a", "b", "c"], ["a", "c"], key)).toEqual(["a", "b", "c"])
    expect(withLeaving(["a", "b", "c"], ["a", "b"], key)).toEqual(["a", "b", "c"])
    expect(withLeaving(["a", "b", "c"], ["c"], key)).toEqual(["a", "b", "c"])
    expect(withLeaving(["a", "b"], ["a", "d"], key)).toEqual(["a", "b", "d"])
    expect(withLeaving(["a", "b"], [], key)).toEqual(["a", "b"])
  })
})

describe("FileUpload", () => {
  const files = ["a", "b", "c"].map((id) => ({ id, name: `${id}.pdf`, size: 1024 }) as FileUploadItem)
  const names = () => slots("file-upload-name").map((name) => name.textContent)
  const open = () => slots("file-upload-row").map((row) => row.dataset.state)

  for (const [place, index] of [
    ["first", 0],
    ["middle", 1],
    ["last", 2],
  ] as const)
    test(`removing the ${place} file closes its row in place`, async () => {
      await render(<FileUpload aria-label="Files" defaultValue={files} />)
      expect(slots("file-upload-row").every((row) => row.hasAttribute("data-initial"))).toBe(true)
      await click(slots("file-upload-remove")[index])
      expect(names()).toEqual(["a.pdf", "b.pdf", "c.pdf"])
      expect(open()).toEqual([0, 1, 2].map((i) => (i === index ? "closed" : "open")))
      await end(slots("file-upload-row")[index])
      expect(names()).toEqual(["a.pdf", "b.pdf", "c.pdf"].filter((_, i) => i !== index))
    })

  test("removing two files quickly leaves none behind, and the last one closes the list", async () => {
    await render(<FileUpload aria-label="Files" defaultValue={files.slice(0, 2)} />)
    await click(slots("file-upload-remove")[0])
    await click(slots("file-upload-remove")[1])
    const list = slot("file-upload-list")!.closest<HTMLElement>('[data-slot="reveal"]')!
    expect(list.dataset.state).toBe("closed")
    await end(list)
    expect(slot("file-upload-list")).toBeNull()
  })

  test("a file added after the list emptied does not bring the old one back", async () => {
    const view = (value: FileUploadItem[]) => <FileUpload aria-label="Files" value={value} onValueChange={() => {}} />
    await render(view([files[0]]))
    await render(view([]))
    await end(slot("file-upload-list")!.closest('[data-slot="reveal"]')!)
    await render(view([files[1]]))
    expect(names()).toEqual(["b.pdf"])
    // The list opens around its first file, so the row itself is already in place.
    expect(slot("file-upload-row")!.hasAttribute("data-initial")).toBe(true)
    await render(view([files[1], files[2]]))
    expect(slots("file-upload-row")[1].hasAttribute("data-initial")).toBe(false)
  })
})

describe("FieldError", () => {
  const form = (error: string) => (
    <Field>
      <FieldLabel>Email</FieldLabel>
      <FieldControl>
        <Input />
      </FieldControl>
      <FieldError>{error}</FieldError>
    </Field>
  )
  const input = () => container.querySelector("input")!

  test("an error that is there at first shows at once; clearing it unlinks it before it has closed", async () => {
    await render(form("Enter an email"))
    expect(slot("reveal")!.hasAttribute("data-initial")).toBe(true)
    await render(form(""))
    expect(slot("field-error")!.textContent).toBe("Enter an email")
    expect(slot("reveal")!.hasAttribute("inert")).toBe(true)
    expect(input().hasAttribute("aria-invalid")).toBe(false)
    expect(input().hasAttribute("aria-describedby")).toBe(false)
    await end(slot("reveal")!)
    expect(slot("field-error")).toBeNull()
  })

  test("an error that comes later opens its space, also when the app mounts it", async () => {
    const conditional = (error?: string) => (
      <Field>
        <FieldLabel>Email</FieldLabel>
        {error && <FieldError>{error}</FieldError>}
      </Field>
    )
    await render(conditional())
    await render(conditional("Enter an email"))
    expect(slot("reveal")!.hasAttribute("data-initial")).toBe(false)
  })
})

describe("TableSelectionBar", () => {
  const table = (selected?: string[]) => (
    <TableSelection defaultValue={selected}>
      <TableSelectionBar />
      <Table aria-label="People">
        <TableBody>
          <TableRow>
            <TableCell>
              <TableRowSelect value="linh" label="Linh" />
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </TableSelection>
  )
  const bar = () => slot("table-selection-bar")

  test("rows picked at first show the bar at once; a first pick opens it, clearing closes it with its words", async () => {
    await render(table(["linh"]))
    expect(bar()!.closest("[data-initial]")).not.toBeNull()
    await render(<div key="other">{table()}</div>)
    expect(bar()).toBeNull()
    await click(slot("table-row-select")!)
    expect(bar()!.closest("[data-initial]")).toBeNull()
    await click(slot("table-row-select")!)
    expect(bar()!.textContent).toContain("1 of 1 row selected")
    await end(slot("reveal")!)
    expect(bar()).toBeNull()
  })
})

describe("Composer", () => {
  test("canceling a reply hands focus to the text and closes the bar with its words", async () => {
    function Chat() {
      const [reply, setReply] = useState<{ author: string; text: string } | undefined>({ author: "Linh", text: "See you at 3?" })
      return <Composer label="Message" replyTo={reply} onCancelReply={() => setReply(undefined)} />
    }
    await render(<Chat />)
    const cancel = container.querySelector<HTMLButtonElement>('button[aria-label="Cancel reply"]')!
    cancel.focus()
    await click(cancel)
    expect(document.activeElement).toBe(slot("composer-input"))
    expect(slot("composer-reply")!.textContent).toContain("See you at 3?")
    expect(slot("composer-input")!.hasAttribute("aria-describedby")).toBe(false)
    await end(slot("reveal")!)
    expect(slot("composer-reply")).toBeNull()
  })
})
