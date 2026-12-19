import { describe, test } from "vitest"
import { h } from "vue"

import * as RB from "@/registry/werewolf/ui/breadcrumb"
import * as RG from "@/registry/werewolf/ui/button-group"
import * as RAS from "@/registry/werewolf/ui/avatar-stack"
import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { Button as RButton } from "@/registry/werewolf/ui/button"
import * as VB from "@/registry/werewolf/vue/ui/breadcrumb"
import * as VG from "@/registry/werewolf/vue/ui/button-group"
import * as VAS from "@/registry/werewolf/vue/ui/avatar-stack"
import { Avatar as VAvatar } from "@/registry/werewolf/vue/ui/avatar"
import { Button as VButton } from "@/registry/werewolf/vue/ui/button"
import { expectParity } from "./helpers/parity"

describe("Breadcrumb", () => {
  test("a path with a collapsed middle", async () => {
    await expectParity(
      <RB.Breadcrumb>
        <RB.BreadcrumbList>
          <RB.BreadcrumbItem><RB.BreadcrumbLink href="/">Home</RB.BreadcrumbLink></RB.BreadcrumbItem>
          <RB.BreadcrumbSeparator />
          <RB.BreadcrumbItem><RB.BreadcrumbEllipsis /></RB.BreadcrumbItem>
          <RB.BreadcrumbSeparator>/</RB.BreadcrumbSeparator>
          <RB.BreadcrumbItem><RB.BreadcrumbPage>Settings</RB.BreadcrumbPage></RB.BreadcrumbItem>
        </RB.BreadcrumbList>
      </RB.Breadcrumb>,
      VB.Breadcrumb,
      {},
      {
        default: () =>
          h(VB.BreadcrumbList, null, () => [
            h(VB.BreadcrumbItem, null, () => h(VB.BreadcrumbLink, { href: "/" }, () => "Home")),
            h(VB.BreadcrumbSeparator),
            h(VB.BreadcrumbItem, null, () => h(VB.BreadcrumbEllipsis)),
            h(VB.BreadcrumbSeparator, null, () => "/"),
            h(VB.BreadcrumbItem, null, () => h(VB.BreadcrumbPage, null, () => "Settings")),
          ]),
      },
    )
  })
  test("a named trail and a router link", async () => {
    await expectParity(
      <RB.Breadcrumb aria-label="Path"><RB.BreadcrumbLink asChild className="font-medium"><a href="/docs">Docs</a></RB.BreadcrumbLink></RB.Breadcrumb>,
      VB.Breadcrumb,
      { "aria-label": "Path" },
      { default: () => h(VB.BreadcrumbLink, { asChild: true, class: "font-medium" }, () => h("a", { href: "/docs" }, "Docs")) },
    )
  })
})

describe("ButtonGroup", () => {
  for (const orientation of ["horizontal", "vertical"] as const)
    for (const variant of ["secondary", "solid", "ghost"] as const)
      for (const attached of [true, false])
        test(`${orientation} ${variant}${attached ? "" : " spaced"}`, async () => {
          await expectParity(
            <RG.ButtonGroup aria-label="Align" orientation={orientation} variant={variant} attached={attached} size="md">
              <RButton>Left</RButton>
              <RG.ButtonGroupSeparator />
              <RButton size="sm" variant="solid">Center</RButton>
              <RButton>Right</RButton>
            </RG.ButtonGroup>,
            VG.ButtonGroup,
            { "aria-label": "Align", orientation, variant, attached, size: "md" },
            {
              default: () => [
                h(VButton, null, () => "Left"),
                h(VG.ButtonGroupSeparator),
                h(VButton, { size: "sm", variant: "solid" }, () => "Center"),
                h(VButton, null, () => "Right"),
              ],
            },
          )
        })
  test("full width", async () => {
    await expectParity(
      <RG.ButtonGroup aria-label="Pick" fullWidth><RButton>One</RButton><RButton>Two</RButton></RG.ButtonGroup>,
      VG.ButtonGroup,
      { "aria-label": "Pick", fullWidth: true },
      { default: () => [h(VButton, null, () => "One"), h(VButton, null, () => "Two")] },
    )
  })
})

describe("AvatarStack", () => {
  const people = ["LT", "AP", "MN", "QV", "HB"]
  for (const max of [2, 3, 5])
    for (const size of [undefined, "sm", "lg"] as const)
      test(`max ${max}, ${size ?? "from first avatar"}`, async () => {
        await expectParity(
          <RAS.AvatarStack max={max} size={size} label={max === 3 ? "Linh, An and 3 others" : undefined}>
            {people.map((p) => <RAvatar key={p} alt="" size="sm">{p}</RAvatar>)}
          </RAS.AvatarStack>,
          VAS.AvatarStack,
          { max, size, label: max === 3 ? "Linh, An and 3 others" : undefined },
          { default: () => people.map((p) => h(VAvatar, { key: p, alt: "", size: "sm" }, () => p)) },
        )
      })
})
