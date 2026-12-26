import { describe, expect, test } from "vitest"

import { Button as RButton } from "@/registry/werewolf/ui/button"
import * as RG from "@/registry/werewolf/ui/toggle-group"
import * as RT from "@/registry/werewolf/ui/toolbar"
import { compositeStep } from "@/registry/werewolf/svelte/lib/composite-focus.svelte"
import { sameOnPage } from "./helpers/from-react"

// Which control holds the Tab stop is set once mounted, and dir is each group primitive's own.
const IGNORE = /^(?:tabindex|dir|data-active)$/

describe("Toolbar", () => {
  for (const orientation of ["horizontal", "vertical"] as const)
    test(orientation, async () => {
      await sameOnPage(<RT.Toolbar aria-label="Formatting" orientation={orientation}>
          <RT.ToolbarGroup aria-label="Style">
            <RG.ToggleGroup type="multiple" aria-label="Text style">
              <RG.ToggleGroupItem value="bold" aria-label="Bold">B</RG.ToggleGroupItem>
              <RG.ToggleGroupItem value="italic" aria-label="Italic">I</RG.ToggleGroupItem>
            </RG.ToggleGroup>
          </RT.ToolbarGroup>
          <RT.ToolbarSeparator />
          <RButton variant="ghost">Share</RButton>
        </RT.Toolbar>, { ignore: IGNORE })
    })

  test("the step rule follows the writing direction and wraps", () => {
    const options = { orientation: "horizontal" as const, loop: true, dir: "rtl" as const }
    expect(compositeStep(0, 3, "ArrowLeft", options)).toBe(1)
    expect(compositeStep(0, 3, "ArrowRight", options)).toBe(2)
    expect(compositeStep(2, 3, "ArrowLeft", { ...options, loop: false })).toBe(2)
    expect(compositeStep(1, 3, "ArrowDown", options)).toBeNull()
  })
})
