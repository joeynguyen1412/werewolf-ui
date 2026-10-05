// @vitest-environment jsdom
// Behavior runs in jsdom (focus, Escape, Tab, scrim). Checklist: WAI-ARIA APG alert dialog pattern, keyboard from the
// modal dialog pattern.
import fs from "node:fs"
import path from "node:path"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/alert-dialog.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { repoRoot } from "./helpers/tokens"
import { contentsWithout } from "./helpers/dialog-title"
import * as AlertDialogModule from "@/registry/werewolf/ui/alert-dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  alertDialogContentClassName,
} from "@/registry/werewolf/ui/alert-dialog"
import {
  dialogContentClassName,
  dialogDescriptionClassName,
  dialogFooterClassName,
  dialogHeaderClassName,
  dialogOverlayClassName,
  dialogTitleClassName,
} from "@/registry/werewolf/ui/dialog"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const alertSpec = spec as ComponentSpec
const source = fs.readFileSync(path.join(repoRoot, "registry/werewolf/ui/alert-dialog.tsx"), "utf8")

let container: HTMLDivElement
let root: Root
let deleted = 0

function Example() {
  return (
    <>
      <button type="button" id="outside">
        Outside
      </button>
      <AlertDialog>
        <AlertDialogTrigger id="trigger">Delete project</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete project?</AlertDialogTitle>
            <AlertDialogDescription>This removes the project and all its files for everyone on your team. You can't undo it.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleted++}>Delete project</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

const q = (sel: string) => document.querySelector<HTMLElement>(sel)
const dialog = () => q('[data-slot="alert-dialog-content"]')
const key = (k: string, extra: KeyboardEventInit = {}) =>
  act(() => {
    ;(document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...extra }))
  })
const open = async () => {
  q("#trigger")!.focus()
  await act(async () => q("#trigger")!.click())
}

beforeEach(async () => {
  deleted = 0
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () => root.render(<Example />))
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  document.body.innerHTML = ""
})

describe("AlertDialog role and name", () => {
  test("content is role=alertdialog, labelled by the title and described by the description", async () => {
    await open()
    const el = dialog()!
    expect(el.getAttribute("role")).toBe("alertdialog")
    expect(document.getElementById(el.getAttribute("aria-labelledby")!)?.textContent).toBe("Delete project?")
    expect(document.getElementById(el.getAttribute("aria-describedby")!)?.textContent).toMatch(/^This removes the project/)
  })
})

describe("AlertDialog modal behavior", () => {
  test("focus starts on Cancel, not the destructive action", async () => {
    await open()
    expect(document.activeElement?.textContent).toBe("Cancel")
    expect(document.activeElement?.getAttribute("data-slot")).toBe("alert-dialog-cancel")
  })

  test("Tab and Shift+Tab stay inside the dialog", async () => {
    await open()
    const cancel = document.activeElement as HTMLElement
    const action = q('[data-slot="alert-dialog-action"]')!
    // The primitive wraps focus at the edges itself; the browser moves it in between.
    action.focus()
    key("Tab")
    expect(dialog()!.contains(document.activeElement)).toBe(true)
    cancel.focus()
    key("Tab", { shiftKey: true })
    expect(dialog()!.contains(document.activeElement)).toBe(true)
  })

  test("the rest of the page is hidden from assistive tech while open", async () => {
    await open()
    expect(container.getAttribute("aria-hidden")).toBe("true")
  })

  test("Escape cancels and focus goes back to the trigger", async () => {
    await open()
    key("Escape")
    expect(dialog()).toBeNull()
    expect(deleted).toBe(0)
    // The focus scope restores focus on the next tick after unmount.
    await act(() => new Promise((r) => setTimeout(r, 0)))
    expect(document.activeElement?.id).toBe("trigger")
  })

  test("a pointer down on the scrim does not close it", async () => {
    await open()
    const overlay = q('[data-slot="alert-dialog-overlay"]')!
    act(() => {
      overlay.dispatchEvent(new Event("pointerdown", { bubbles: true, cancelable: true }))
      overlay.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))
    })
    expect(dialog()).not.toBeNull()
  })

  test("Cancel only closes; Action runs and closes", async () => {
    await open()
    await act(async () => q('[data-slot="alert-dialog-cancel"]')!.click())
    expect(dialog()).toBeNull()
    expect(deleted).toBe(0)
    await open()
    await act(async () => q('[data-slot="alert-dialog-action"]')!.click())
    expect(dialog()).toBeNull()
    expect(deleted).toBe(1)
  })
})

describe("AlertDialog structure", () => {
  test("exports the parts agents guess, with kebab-case data-slot", () => {
    for (const name of ["AlertDialog", "AlertDialogTrigger", "AlertDialogPortal", "AlertDialogOverlay", "AlertDialogContent", "AlertDialogHeader", "AlertDialogFooter", "AlertDialogTitle", "AlertDialogDescription", "AlertDialogAction", "AlertDialogCancel"]) {
      expect(AlertDialogModule, name).toHaveProperty(name)
      const slot = name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()
      expect(source, slot).toContain(`data-slot="${slot}"`)
    }
  })

  test("no corner close and no showCloseButton", () => {
    expect(source).not.toMatch(/showCloseButton|XIcon|dialogCloseClassName/)
  })

  test("Cancel is secondary and Action destructive by default", async () => {
    await open()
    expect(q('[data-slot="alert-dialog-cancel"]')!.className).toContain("bg-background-surface")
    expect(q('[data-slot="alert-dialog-action"]')!.className).toContain("bg-danger")
  })

  test("reuses Dialog's class strings instead of copying them, and only narrows the panel", () => {
    for (const name of ["dialogOverlayClassName", "dialogContentClassName", "dialogHeaderClassName", "dialogFooterClassName", "dialogTitleClassName", "dialogDescriptionClassName"]) {
      expect(source, name).toContain(name)
    }
    // No long class string of its own.
    expect(source.match(/"[^"\n]{40,}"/g)?.filter((s) => !s.includes("@/"))).toBeUndefined()
    const classes = alertDialogContentClassName.split(/\s+/)
    expect(classes).toContain("max-w-md")
    expect(classes).not.toContain("max-w-lg")
    expect(classes.filter((c) => c !== "max-w-md").sort()).toEqual(dialogContentClassName.split(/\s+/).filter((c) => c !== "max-w-lg").sort())
  })
})

describe("AlertDialog matches components/alert-dialog.spec.json", () => {
  test("applies every bound token across parts", () => {
    const classes = new Set(
      [dialogOverlayClassName, alertDialogContentClassName, dialogHeaderClassName, dialogTitleClassName, dialogDescriptionClassName, dialogFooterClassName]
        .join(" ")
        .split(/\s+/)
    )
    const missing = bindingsFor(alertSpec, {})
      .filter((b) => !classes.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })
})

// Title and Description are both required. Same static check as DialogTitle: real JSX only, each content on its own.
describe("every AlertDialogContent has a title and a description", () => {
  const skip = new Set(["node_modules", ".next", "dist", ".git", "test"])
  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      if (skip.has(e.name)) return []
      const full = path.join(dir, e.name)
      return e.isDirectory() ? walk(full) : /\.(tsx|jsx)$/.test(e.name) ? [full] : []
    })
  const sources = [path.join(repoRoot, "registry"), path.join(repoRoot, "apps/docs")].flatMap(walk).map((f) => ({ where: path.relative(repoRoot, f), code: fs.readFileSync(f, "utf8") }))
  const examples = alertSpec.examples.map((e) => ({ where: `alert-dialog.spec.json "${e.title}"`, code: `export const Example = () => (<>\n${e.code}\n</>)` }))
  const missing = (required: string) =>
    [...sources, ...examples].filter((s) => contentsWithout(s.code, "AlertDialogContent", required) > 0).map((s) => s.where)

  test("the check ignores strings and checks each content", () => {
    const code = `const S = "<AlertDialogContent><AlertDialogDescription>x</AlertDialogDescription></AlertDialogContent>"
export const A = () => <AlertDialogContent><AlertDialogTitle>t</AlertDialogTitle></AlertDialogContent>`
    expect(contentsWithout(code, "AlertDialogContent", "AlertDialogDescription")).toBe(1)
    expect(contentsWithout(code, "AlertDialogContent", "AlertDialogTitle")).toBe(0)
  })

  test("title", () => expect(missing("AlertDialogTitle")).toEqual([]))
  test("description", () => expect(missing("AlertDialogDescription")).toEqual([]))
})

describe("AlertDialog copy", () => {
  const texts = [JSON.stringify(alertSpec.examples), source, fs.readFileSync(path.join(repoRoot, "apps/docs/lib/previews.ts"), "utf8")]
  test("no stock confirm copy; the action says what it does", () => {
    for (const t of texts) {
      expect(t).not.toMatch(/Are you absolutely sure|This action cannot be undone/i)
      expect(t).not.toMatch(/<AlertDialogAction>(Continue|OK|Yes)<|"AlertDialogAction", \{\}, "(Continue|OK|Yes)"/)
    }
    expect(alertSpec.examples[0].code).toContain("<AlertDialogAction>Delete project</AlertDialogAction>")
    expect(alertSpec.examples[0].code).toContain("<AlertDialogTitle>Delete project?</AlertDialogTitle>")
  })
})
