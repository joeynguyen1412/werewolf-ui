import { describe, test } from "vitest"

import { Badge as ReactBadge } from "@/registry/werewolf/ui/badge"
import * as R from "@/registry/werewolf/ui/card"
import { Kbd as ReactKbd, KbdGroup as ReactKbdGroup } from "@/registry/werewolf/ui/kbd"
import { expectParity, sv, ui } from "./helpers/parity"

const variants = ["default", "accent", "destructive", "success", "warning", "info", "outline", "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"] as const

describe("Badge", () => {
  const imp = ui("badge", "Badge")
  for (const variant of variants)
    for (const size of ["sm", "md"] as const)
      test(`${variant} ${size}`, async () => {
        await expectParity(<ReactBadge variant={variant} size={size}>New</ReactBadge>, sv(imp, `<Badge variant="${variant}" size="${size}">New</Badge>`))
      })
  test("with a dot", async () => {
    await expectParity(<ReactBadge variant="success" dot>Live</ReactBadge>, sv(imp, `<Badge variant="success" dot>Live</Badge>`))
  })
  test("a named dot alone, with a ring", async () => {
    await expectParity(<ReactBadge variant="accent" dot ring aria-label="Unread" />, sv(imp, `<Badge variant="accent" dot ring aria-label="Unread" />`))
  })
  test("a decorative dot alone", async () => {
    await expectParity(<ReactBadge dot />, sv(imp, `<Badge dot />`))
  })
})

describe("Card", () => {
  const imp = ui("card", "Card", "CardMedia", "CardHeader", "CardTitle", "CardDescription", "CardAction", "CardContent", "CardFooter")
  for (const variant of ["outline", "sunken", "glass"] as const)
    for (const size of ["sm", "md"] as const)
      test(`${variant} ${size} with every part`, async () => {
        await expectParity(
          <R.Card variant={variant} size={size}>
            <R.CardMedia><img alt="" /></R.CardMedia>
            <R.CardHeader>
              <R.CardTitle>Plan</R.CardTitle>
              <R.CardDescription>Monthly</R.CardDescription>
              <R.CardAction>Edit</R.CardAction>
            </R.CardHeader>
            <R.CardContent>Body</R.CardContent>
            <R.CardFooter className="justify-end">Footer</R.CardFooter>
          </R.Card>,
          sv(imp, `<Card variant="${variant}" size="${size}">
  <CardMedia><img alt="" /></CardMedia>
  <CardHeader>
    <CardTitle>Plan</CardTitle>
    <CardDescription>Monthly</CardDescription>
    <CardAction>Edit</CardAction>
  </CardHeader>
  <CardContent>Body</CardContent>
  <CardFooter class="justify-end">Footer</CardFooter>
</Card>`),
        )
      })
})

describe("Kbd", () => {
  const imp = ui("kbd", "Kbd", "KbdGroup")
  test.each(["sm", "md"] as const)("size %s matches React", async (size) => {
    await expectParity(<ReactKbd size={size}>K</ReactKbd>, sv(imp, `<Kbd size="${size}">K</Kbd>`))
  })
  test("a class merges over the defaults", async () => {
    await expectParity(<ReactKbd className="text-text-primary">K</ReactKbd>, sv(imp, `<Kbd class="text-text-primary">K</Kbd>`))
  })
  test("KbdGroup matches React", async () => {
    await expectParity(<ReactKbdGroup className="gap-sm" />, sv(imp, `<KbdGroup class="gap-sm" />`))
  })
})
