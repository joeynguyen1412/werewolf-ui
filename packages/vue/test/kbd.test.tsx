import { describe, test } from "vitest"

import { Kbd as ReactKbd, KbdGroup as ReactKbdGroup } from "@/registry/werewolf/ui/kbd"
import { Kbd, KbdGroup } from "@/registry/werewolf/vue/ui/kbd"
import { expectParity } from "./helpers/parity"

describe("Kbd", () => {
  test.each(["sm", "md"] as const)("size %s matches React", async (size) => {
    await expectParity(<ReactKbd size={size}>K</ReactKbd>, Kbd, { size }, { default: () => "K" })
  })

  test("a class merges over the defaults", async () => {
    await expectParity(<ReactKbd className="text-text-primary">K</ReactKbd>, Kbd, { class: "text-text-primary" }, { default: () => "K" })
  })

  test("KbdGroup matches React", async () => {
    await expectParity(<ReactKbdGroup className="gap-sm" />, KbdGroup, { class: "gap-sm" })
  })
})
