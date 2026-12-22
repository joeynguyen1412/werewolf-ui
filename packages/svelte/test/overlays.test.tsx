import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import * as RA from "@/registry/werewolf/ui/alert-dialog"
import * as RP from "@/registry/werewolf/ui/popover"
import { expectClientParity, mountSvelte, sv, ui } from "./helpers/parity"

// Focus guards, the scroll lock and where the panel is placed are each primitive's own. The Svelte primitive also marks
// a modal panel aria-modal, where the React one hides the page behind with aria-hidden.
const IGNORE = /^(?:tabindex|data-aria-hidden|aria-hidden|aria-modal|data-dismissable-layer|dir|data-side|data-align|style)$/
const alert = ui("alert-dialog", "AlertDialog", "AlertDialogContent", "AlertDialogHeader", "AlertDialogMedia", "AlertDialogTitle", "AlertDialogDescription", "AlertDialogFooter", "AlertDialogCancel", "AlertDialogAction")

describe("AlertDialog", () => {
  for (const size of ["sm", "md"] as const)
    test(`open, ${size}`, async () => {
      await expectClientParity(
        <RA.AlertDialog open>
          <RA.AlertDialogContent size={size}>
            <RA.AlertDialogHeader>
              <RA.AlertDialogMedia>!</RA.AlertDialogMedia>
              <RA.AlertDialogTitle>Delete project?</RA.AlertDialogTitle>
              <RA.AlertDialogDescription>This cannot be undone.</RA.AlertDialogDescription>
            </RA.AlertDialogHeader>
            <RA.AlertDialogFooter>
              <RA.AlertDialogCancel>Cancel</RA.AlertDialogCancel>
              <RA.AlertDialogAction>Delete project</RA.AlertDialogAction>
            </RA.AlertDialogFooter>
          </RA.AlertDialogContent>
        </RA.AlertDialog>,
        sv(alert, `<AlertDialog open>
  <AlertDialogContent size="${size}">
    <AlertDialogHeader><AlertDialogMedia>!</AlertDialogMedia><AlertDialogTitle>Delete project?</AlertDialogTitle><AlertDialogDescription>This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
    <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction>Delete project</AlertDialogAction></AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>`),
        { ignore: IGNORE },
      )
    })
  test("Cancel takes focus, and Action runs its handler and closes", async () => {
    const { destroy } = await mountSvelte(
      sv(alert, `<AlertDialog bind:open><AlertDialogContent><AlertDialogTitle>Delete?</AlertDialogTitle><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onclick={() => (ran = true)}>Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog><output>{ran} {open}</output>`, `let open = $state(true)\nlet ran = $state(false)`),
    )
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(document.activeElement?.getAttribute("data-slot")).toBe("alert-dialog-cancel")
    document.querySelector<HTMLButtonElement>('[data-slot="alert-dialog-action"]')!.click()
    flushSync()
    expect(document.querySelector("output")!.textContent).toBe("true false")
    destroy()
  })
})

// The Svelte primitive also names the panel by its trigger (aria-labelledby); the React one leaves it unnamed.
const POPOVER_IGNORE = new RegExp(`${IGNORE.source}|^aria-labelledby$`)
const popover = ui("popover", "Popover", "PopoverTrigger", "PopoverContent", "PopoverClose")

describe("Popover", () => {
  test("open", async () => {
    await expectClientParity(
      <RP.Popover open>
        <RP.PopoverTrigger>Filter</RP.PopoverTrigger>
        <RP.PopoverContent className="w-80">
          Body<RP.PopoverClose>Done</RP.PopoverClose>
        </RP.PopoverContent>
      </RP.Popover>,
      sv(popover, `<Popover open><PopoverTrigger>Filter</PopoverTrigger><PopoverContent class="w-80">Body<PopoverClose>Done</PopoverClose></PopoverContent></Popover>`),
      { ignore: POPOVER_IGNORE },
    )
  })
})

describe("Popover, bound", () => {
  test("bind:open that starts undefined follows the popover", async () => {
    const { host, destroy } = await mountSvelte(sv(popover, `<Popover bind:open><PopoverTrigger>Filter</PopoverTrigger><PopoverContent>Body</PopoverContent></Popover><output>{String(open)}</output>`, "let open = $state<boolean | undefined>()"))
    host.querySelector<HTMLButtonElement>('[data-slot="popover-trigger"]')!.click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("true")
    destroy()
  })
})
