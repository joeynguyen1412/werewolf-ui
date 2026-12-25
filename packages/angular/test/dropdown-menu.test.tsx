import { IconCopy as RCopy, IconDots as RDots, IconTrash as RTrash } from "@tabler/icons-react"
import { describe, expect, test } from "vitest"

import * as RB from "@/registry/werewolf/ui/button"
import * as RM from "@/registry/werewolf/ui/dropdown-menu"
import { sameAsReact, sameOnPage } from "./helpers/from-react"

// What the primitives write on their own: their layer and focus bookkeeping, where the menu sits, and the highlight
// that follows focus.
const IGNORE = /^(?:tabindex|dir|style|data-aria-hidden|aria-hidden|data-dismissable-layer|data-side|data-align|data-highlighted|data-orientation|aria-controls|aria-labelledby|id)$/
// React draws its menus inside a layer of its own (display: contents), which Angular does not need.
const normalize = (html: string) => html.replaceAll('<div data-slot="dropdown-menu-layer" class="contents pointer-events-auto">', "<div>")

Element.prototype.scrollIntoView ||= () => {}
Element.prototype.hasPointerCapture ||= () => false
Element.prototype.releasePointerCapture ||= () => {}

const reactTrigger = (
  <RM.DropdownMenuTrigger asChild>
    <RB.Button variant="secondary" iconOnly aria-label="More actions"><RDots size={16} /></RB.Button>
  </RM.DropdownMenuTrigger>
)

describe("DropdownMenu", () => {
  test("closed: the trigger", async () => {
    await sameAsReact(<RM.DropdownMenu>
        {reactTrigger}
        <RM.DropdownMenuContent><RM.DropdownMenuItem>Rename</RM.DropdownMenuItem></RM.DropdownMenuContent>
      </RM.DropdownMenu>, { ignore: new RegExp(`${IGNORE.source}|^(?:aria-haspopup|aria-expanded|data-state)$`) })
  })

  test("open: items, icons, a shortcut, a separator, destructive and disabled", async () => {
    await sameOnPage(<RM.DropdownMenu open>
        {reactTrigger}
        <RM.DropdownMenuContent align="end" className="w-56">
          <RM.DropdownMenuItem leadingIcon={<RCopy size={16} />}>Duplicate</RM.DropdownMenuItem>
          <RM.DropdownMenuItem shortcut="⌘D" inset>Rename</RM.DropdownMenuItem>
          <RM.DropdownMenuSeparator />
          <RM.DropdownMenuItem destructive leadingIcon={<RTrash size={16} />}>Delete project</RM.DropdownMenuItem>
          <RM.DropdownMenuItem disabled>Team settings</RM.DropdownMenuItem>
        </RM.DropdownMenuContent>
      </RM.DropdownMenu>, { ignore: IGNORE, normalize })
  })

  test("open: a label, groups, checkbox and radio items", async () => {
    await sameOnPage(<RM.DropdownMenu open>
        <RM.DropdownMenuTrigger>View</RM.DropdownMenuTrigger>
        <RM.DropdownMenuContent>
          <RM.DropdownMenuLabel inset>Show</RM.DropdownMenuLabel>
          <RM.DropdownMenuGroup>
            <RM.DropdownMenuCheckboxItem checked>Grid</RM.DropdownMenuCheckboxItem>
            <RM.DropdownMenuCheckboxItem>Rulers</RM.DropdownMenuCheckboxItem>
            <RM.DropdownMenuCheckboxItem checked="indeterminate">Guides</RM.DropdownMenuCheckboxItem>
          </RM.DropdownMenuGroup>
          <RM.DropdownMenuSeparator />
          <RM.DropdownMenuRadioGroup value="edited">
            <RM.DropdownMenuRadioItem value="edited">Last edited</RM.DropdownMenuRadioItem>
            <RM.DropdownMenuRadioItem value="name" disabled>Name</RM.DropdownMenuRadioItem>
          </RM.DropdownMenuRadioGroup>
        </RM.DropdownMenuContent>
      </RM.DropdownMenu>, { ignore: IGNORE, normalize })
  })
})
