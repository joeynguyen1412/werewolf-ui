import { describe, expect, test } from "vitest"

import * as RA from "@/registry/werewolf/ui/accordion"
import * as RC from "@/registry/werewolf/ui/collapsible"
import * as RS from "@/registry/werewolf/ui/scroll-area"
import { Avatar as ReactAvatar } from "@/registry/werewolf/ui/avatar"
import { sameAsReact } from "./helpers/from-react"

describe("Accordion", () => {
  for (const type of ["single", "multiple"] as const)
    for (const headingLevel of [2, 3] as const)
      test(`${type}, h${headingLevel}`, async () => {
        const items = (
          <>
            <RA.AccordionItem value="a"><RA.AccordionTrigger>Shipping</RA.AccordionTrigger><RA.AccordionContent>Two days.</RA.AccordionContent></RA.AccordionItem>
            <RA.AccordionItem value="b" disabled><RA.AccordionTrigger>Returns</RA.AccordionTrigger><RA.AccordionContent>Thirty days.</RA.AccordionContent></RA.AccordionItem>
          </>
        )
        await sameAsReact(type === "single" ? (
            <RA.Accordion type="single" defaultValue="a" headingLevel={headingLevel}>{items}</RA.Accordion>
          ) : (
            <RA.Accordion type="multiple" defaultValue={["a"]} headingLevel={headingLevel}>{items}</RA.Accordion>
          ), { ignore: /^style$/ })
      })
})

describe("Collapsible", () => {
  for (const open of [true, false])
    for (const disabled of [false, true])
      test(`${open ? "open" : "closed"}${disabled ? ", disabled" : ""}`, async () => {
        await sameAsReact(<RC.Collapsible defaultOpen={open} disabled={disabled}>
            <RC.CollapsibleTrigger>Details</RC.CollapsibleTrigger>
            <RC.CollapsibleContent>More text.</RC.CollapsibleContent>
          </RC.Collapsible>, { ignore: /^aria-controls$/ })
      })
})

describe("Avatar", () => {
  for (const variant of ["soft", "solid"] as const)
    for (const size of ["xs", "sm", "md", "lg", "xl"] as const)
      test(`${variant} ${size}`, async () => {
        await sameAsReact(<ReactAvatar variant={variant} size={size} alt="Ada Lovelace" name="Ada Lovelace" />)
      })
  test.each([
    [{ alt: "Ada", color: "teal", shape: "square" }, `alt="Ada" color="teal" shape="square"`],
    [{ alt: "Ada", status: "online" }, `alt="Ada" status="online"`],
    [{ alt: "", status: "away", statusLabel: "Vắng mặt" }, `alt="" status="away" statusLabel="Vắng mặt"`],
    [{ alt: "" }, `alt=""`],
  ] as const)("%o", async (reactProps, attrs) => {
    await sameAsReact(<ReactAvatar {...(reactProps as unknown as { alt: string })}>AL</ReactAvatar>)
  })
})

describe("ScrollArea", () => {
  for (const orientation of ["vertical", "horizontal", "both"] as const)
    for (const type of ["auto", "always"] as const)
      test(`${orientation}, ${type}`, async () => {
        await sameAsReact(<RS.ScrollArea orientation={orientation} type={type} label="Messages" className="h-40">Rows</RS.ScrollArea>)
      })
})
