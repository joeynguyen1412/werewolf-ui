import { describe, test } from "vitest"

import * as RB from "@/registry/werewolf/ui/breadcrumb"
import * as RG from "@/registry/werewolf/ui/button-group"
import * as RAS from "@/registry/werewolf/ui/avatar-stack"
import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { Button as RButton } from "@/registry/werewolf/ui/button"
import { expectParity, sv, ui } from "./helpers/parity"

describe("Breadcrumb", () => {
  const imp = ui("breadcrumb", "Breadcrumb", "BreadcrumbList", "BreadcrumbItem", "BreadcrumbLink", "BreadcrumbSeparator", "BreadcrumbEllipsis", "BreadcrumbPage")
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
      sv(imp, `<Breadcrumb>
  <BreadcrumbList>
    <BreadcrumbItem><BreadcrumbLink href="/">Home</BreadcrumbLink></BreadcrumbItem>
    <BreadcrumbSeparator />
    <BreadcrumbItem><BreadcrumbEllipsis /></BreadcrumbItem>
    <BreadcrumbSeparator>/</BreadcrumbSeparator>
    <BreadcrumbItem><BreadcrumbPage>Settings</BreadcrumbPage></BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>`),
    )
  })
  test("a named trail and a link of the app's own", async () => {
    await expectParity(
      <RB.Breadcrumb aria-label="Path"><RB.BreadcrumbLink asChild className="font-medium"><a href="/docs">Docs</a></RB.BreadcrumbLink></RB.Breadcrumb>,
      sv(imp, `<Breadcrumb aria-label="Path"><BreadcrumbLink class="font-medium">{#snippet child({ props })}<a href="/docs" {...props}>Docs</a>{/snippet}</BreadcrumbLink></Breadcrumb>`),
    )
  })
})

describe("ButtonGroup", () => {
  const imp = [ui("button-group", "ButtonGroup", "ButtonGroupSeparator"), ui("button", "Button")]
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
            sv(imp, `<ButtonGroup aria-label="Align" orientation="${orientation}" variant="${variant}" attached={${attached}} size="md">
  <Button>Left</Button>
  <ButtonGroupSeparator />
  <Button size="sm" variant="solid">Center</Button>
  <Button>Right</Button>
</ButtonGroup>`),
          )
        })
  test("full width", async () => {
    await expectParity(
      <RG.ButtonGroup aria-label="Pick" fullWidth><RButton>One</RButton><RButton>Two</RButton></RG.ButtonGroup>,
      sv(imp, `<ButtonGroup aria-label="Pick" fullWidth><Button>One</Button><Button>Two</Button></ButtonGroup>`),
    )
  })
})

describe("AvatarStack", () => {
  const people = ["LT", "AP", "MN", "QV", "HB"]
  const imp = [ui("avatar-stack", "AvatarStack"), ui("avatar", "Avatar")]
  for (const max of [2, 3, 5])
    for (const size of [undefined, "sm", "lg"] as const)
      test(`max ${max}, ${size ?? "from first avatar"}`, async () => {
        const label = max === 3 ? "Linh, An and 3 others" : undefined
        await expectParity(
          <RAS.AvatarStack max={max} size={size} label={label}>
            {people.map((p) => <RAvatar key={p} alt="" size="sm">{p}</RAvatar>)}
          </RAS.AvatarStack>,
          sv(
            imp,
            `<AvatarStack {avatars} max={${max}} ${size ? `size="${size}"` : ""} ${label ? `label="${label}"` : ""}>
  {#snippet avatar(props, i)}<Avatar {...props}>{initials[i]}</Avatar>{/snippet}
</AvatarStack>`,
            `const initials = ${JSON.stringify(people)}\nconst avatars = initials.map(() => ({ alt: "", size: "sm" as const }))`,
          ),
        )
      })
})
