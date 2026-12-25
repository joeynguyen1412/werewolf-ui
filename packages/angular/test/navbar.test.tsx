import { IconLayoutGrid as RGrid } from "@tabler/icons-react"
import { describe, test } from "vitest"

import * as RB from "@/registry/werewolf/ui/button"
import * as RN from "@/registry/werewolf/ui/navbar"
import { sameAsReact } from "./helpers/from-react"

// The primitives' own bookkeeping on the submenu and sheet triggers.
const IGNORE = /^(?:aria-controls|data-state|aria-haspopup|aria-expanded|id)$/

Element.prototype.scrollIntoView ||= () => {}
Element.prototype.hasPointerCapture ||= () => false

const reactBar = (sticky = false) => (
  <RN.Navbar label="Main" sticky={sticky} className="w-full">
    <RN.NavbarBrand href="#home">Acme</RN.NavbarBrand>
    <RN.NavbarLinks>
      <RN.NavbarLink href="#overview">Overview</RN.NavbarLink>
      <RN.NavbarMenu label="Product">
        <RGrid size={16} />
        <RN.NavbarLink href="#features">Features</RN.NavbarLink>
        <RN.NavbarLink href="#pricing" active>Pricing</RN.NavbarLink>
      </RN.NavbarMenu>
      <RN.NavbarLink href="#reports">Reports</RN.NavbarLink>
    </RN.NavbarLinks>
    <RN.NavbarActions>
      <RB.Button variant="ghost">Sign in</RB.Button>
      {sticky ? null : <RB.Button>Get started</RB.Button>}
    </RN.NavbarActions>
  </RN.Navbar>
)

describe("Navbar", () => {
  for (const sticky of [false, true])
    test(`brand, links, a submenu and actions${sticky ? ", sticky" : ""}`, async () => {
      await sameAsReact(reactBar(sticky), { ignore: IGNORE })
    })
})
