import { describe, test } from "vitest"

import * as RB from "@/registry/werewolf/ui/breadcrumb"
import * as RG from "@/registry/werewolf/ui/button-group"
import * as RAS from "@/registry/werewolf/ui/avatar-stack"
import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { Button as RButton } from "@/registry/werewolf/ui/button"
import { sameAsReact } from "./helpers/from-react"

describe("Breadcrumb", () => {
  test("a path with a collapsed middle", async () => {
    await sameAsReact(<RB.Breadcrumb>
        <RB.BreadcrumbList>
          <RB.BreadcrumbItem><RB.BreadcrumbLink href="/">Home</RB.BreadcrumbLink></RB.BreadcrumbItem>
          <RB.BreadcrumbSeparator />
          <RB.BreadcrumbItem><RB.BreadcrumbEllipsis /></RB.BreadcrumbItem>
          <RB.BreadcrumbSeparator>/</RB.BreadcrumbSeparator>
          <RB.BreadcrumbItem><RB.BreadcrumbPage>Settings</RB.BreadcrumbPage></RB.BreadcrumbItem>
        </RB.BreadcrumbList>
      </RB.Breadcrumb>)
  })
  test("a named trail and a link of the app's own", async () => {
    await sameAsReact(<RB.Breadcrumb aria-label="Path"><RB.BreadcrumbLink asChild className="font-medium"><a href="/docs">Docs</a></RB.BreadcrumbLink></RB.Breadcrumb>)
  })
})

describe("ButtonGroup", () => {
  for (const orientation of ["horizontal", "vertical"] as const)
    for (const variant of ["secondary", "solid", "ghost"] as const)
      for (const attached of [true, false])
        test(`${orientation} ${variant}${attached ? "" : " spaced"}`, async () => {
          await sameAsReact(<RG.ButtonGroup aria-label="Align" orientation={orientation} variant={variant} attached={attached} size="md">
              <RButton>Left</RButton>
              <RG.ButtonGroupSeparator />
              <RButton size="sm" variant="solid">Center</RButton>
              <RButton>Right</RButton>
            </RG.ButtonGroup>)
        })
  test("full width", async () => {
    await sameAsReact(<RG.ButtonGroup aria-label="Pick" fullWidth><RButton>One</RButton><RButton>Two</RButton></RG.ButtonGroup>)
  })
})

describe("AvatarStack", () => {
  const people = ["LT", "AP", "MN", "QV", "HB"]
  for (const max of [2, 3, 5])
    for (const size of [undefined, "sm", "lg"] as const)
      test(`max ${max}, ${size ?? "from first avatar"}`, async () => {
        const label = max === 3 ? "Linh, An and 3 others" : undefined
        await sameAsReact(<RAS.AvatarStack max={max} size={size} label={label}>
            {people.map((p) => <RAvatar key={p} alt="" size="sm">{p}</RAvatar>)}
          </RAS.AvatarStack>)
      })
})
