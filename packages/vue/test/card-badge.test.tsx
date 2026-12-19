import { describe, test } from "vitest"
import { h } from "vue"

import { Badge as ReactBadge } from "@/registry/werewolf/ui/badge"
import * as R from "@/registry/werewolf/ui/card"
import { Badge } from "@/registry/werewolf/vue/ui/badge"
import * as V from "@/registry/werewolf/vue/ui/card"
import { expectParity } from "./helpers/parity"

const variants = ["default", "accent", "destructive", "success", "warning", "info", "outline", "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"] as const

describe("Badge", () => {
  for (const variant of variants)
    for (const size of ["sm", "md"] as const)
      test(`${variant} ${size}`, async () => {
        await expectParity(<ReactBadge variant={variant} size={size}>New</ReactBadge>, Badge, { variant, size }, { default: () => "New" })
      })
  test("with a dot", async () => {
    await expectParity(<ReactBadge variant="success" dot>Live</ReactBadge>, Badge, { variant: "success", dot: true }, { default: () => "Live" })
  })
  test("a named dot alone, with a ring", async () => {
    await expectParity(<ReactBadge variant="accent" dot ring aria-label="Unread" />, Badge, { variant: "accent", dot: true, ring: true, "aria-label": "Unread" })
  })
  test("a decorative dot alone", async () => {
    await expectParity(<ReactBadge dot>{" "}</ReactBadge>, Badge, { dot: true }, { default: () => " " })
  })
})

describe("Card", () => {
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
          V.Card,
          { variant, size },
          {
            default: () => [
              h(V.CardMedia, null, () => h("img", { alt: "" })),
              h(V.CardHeader, null, () => [
                h(V.CardTitle, null, () => "Plan"),
                h(V.CardDescription, null, () => "Monthly"),
                h(V.CardAction, null, () => "Edit"),
              ]),
              h(V.CardContent, null, () => "Body"),
              h(V.CardFooter, { class: "justify-end" }, () => "Footer"),
            ],
          },
        )
      })
})
