import { expect, test } from "vitest"

import { PRESALE_KEY, prefsScript } from "@/lib/site-prefs"

test("the head script restores a dismissed site notice before paint", () => {
  expect(PRESALE_KEY).toBe("werewolf-presale-dismissed")
  expect(prefsScript).toContain(`localStorage.getItem("${PRESALE_KEY}")`)
  expect(prefsScript).toContain("data-presale-dismissed")
})
