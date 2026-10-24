// @vitest-environment jsdom
// P2 and P3 props for Card, Dialog, AlertDialog and Avatar.
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { Card, CardContent, CardHeader, CardMedia, cardMediaClassName, cardVariantClassNames } from "@/registry/werewolf/ui/card"
import { Dialog, DialogBody, DialogContent, DialogTitle, dialogBodyClassName, dialogContentClassName } from "@/registry/werewolf/ui/dialog"
import { alertDialogMediaClassName, alertDialogSizeClassNames, AlertDialogMedia } from "@/registry/werewolf/ui/alert-dialog"
import { Avatar, avatarVariants, hueFromName, initialsFromName } from "@/registry/werewolf/ui/avatar"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const html = (node: React.ReactElement) => renderToStaticMarkup(node)

describe("Card P2 and P3 props", () => {
  test("variant sets data-variant and its surface classes", () => {
    const out = html(<Card variant="sunken">x</Card>)
    expect(out).toContain('data-variant="sunken"')
    expect(out).toContain("bg-background-sunken")
    // Page cards never take a shadow, and sunken keeps the border so its edge shows on the page.
    expect(out).not.toMatch(/shadow-/)
    expect(out).not.toContain("border-transparent")
    expect(out).toContain("border-border")
    expect(Object.keys(cardVariantClassNames)).toEqual(["outline", "sunken"])
    expect(html(<Card>x</Card>)).toContain('data-variant="outline"')
  })

  test("size sm swaps spacing-xl for spacing-lg on the parts", () => {
    const out = html(
      <Card size="sm">
        <CardHeader>h</CardHeader>
        <CardContent>c</CardContent>
      </Card>
    )
    expect(out).toContain('data-size="sm"')
    expect(out).toContain("group-data-dense/card:p-lg")
    expect(out).toContain("group-data-dense/card:px-lg")
  })

  test("CardMedia is full bleed with data-slot", () => {
    const out = html(<CardMedia>m</CardMedia>)
    expect(out).toContain('data-slot="card-media"')
    expect(cardMediaClassName).toContain("overflow-hidden")
  })
})

describe("Dialog P2 and P3 props", () => {
  test("DialogBody scrolls and the panel turns into a column around it", () => {
    expect(html(<DialogBody>b</DialogBody>)).toContain('data-slot="dialog-body"')
    expect(dialogBodyClassName).toContain("overflow-y-auto")
    expect(dialogBodyClassName).toContain("min-h-0")
    // 4px top and bottom: the focus ring (2px offset + 2px width) of the first and last control is not clipped.
    expect(dialogBodyClassName).toContain("py-xs")
    expect(dialogContentClassName).toContain("has-[>[data-slot=dialog-body]]:overflow-hidden")
  })

  const openDialog = async (dismissible: boolean) => {
    const host = document.createElement("div")
    document.body.appendChild(host)
    const root = createRoot(host)
    let open = true
    await act(async () => {
      root.render(
        <Dialog defaultOpen onOpenChange={(next) => (open = next)}>
          <DialogContent dismissible={dismissible} aria-describedby={undefined}>
            <DialogTitle>Edit</DialogTitle>
          </DialogContent>
        </Dialog>
      )
    })
    await act(async () => new Promise((r) => setTimeout(r, 0)))
    await act(async () => {
      document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }))
    })
    const content = document.querySelector('[data-slot="dialog-content"]')
    await act(async () => root.unmount())
    host.remove()
    return { open, content }
  }

  test("dismissible={false} keeps the dialog open on an outside click", async () => {
    const { open, content } = await openDialog(false)
    expect(open).toBe(true)
    expect(content?.getAttribute("data-dismissible")).toBe("false")
  })

  test("by default an outside click closes it", async () => {
    const { open } = await openDialog(true)
    expect(open).toBe(false)
  })
})

describe("AlertDialog P3 props", () => {
  test("AlertDialogMedia is decorative on the danger soft fill", () => {
    const out = html(<AlertDialogMedia>!</AlertDialogMedia>)
    expect(out).toContain('data-slot="alert-dialog-media"')
    expect(out).toContain('aria-hidden="true"')
    expect(alertDialogMediaClassName).toContain("bg-background-danger")
    expect(alertDialogSizeClassNames.sm).toBe("max-w-sm")
  })
})

describe("Avatar P2 and P3 props", () => {
  test("name derives initials and a stable hue", () => {
    expect(initialsFromName("Ada Lovelace")).toBe("AL")
    expect(initialsFromName("ada")).toBe("A")
    expect(initialsFromName("  ")).toBe("")
    expect(hueFromName("Ada Lovelace")).toBe(hueFromName("Ada Lovelace"))
    const out = html(<Avatar name="Ada Lovelace" alt="Ada Lovelace" />)
    expect(out).toContain(">AL<")
    expect(out).toContain(`data-color="${hueFromName("Ada Lovelace")}"`)
    expect(html(<Avatar name="Ada Lovelace" alt="Ada" color="blue" />)).toContain('data-color="blue"')
  })

  test("status draws a hidden dot and adds the word to the name", () => {
    const out = html(<Avatar alt="Ada Lovelace" status="busy">AL</Avatar>)
    expect(out).toContain('data-slot="avatar-status"')
    expect(out).toContain("bg-danger")
    expect(out).toContain('aria-label="Ada Lovelace, Busy"')
    expect(html(<Avatar alt="Ada" status="online" statusLabel="Trực tuyến">A</Avatar>)).toContain('aria-label="Ada, Trực tuyến"')
    expect(out).toContain("bg-background-surface")
    expect(out).not.toContain("ring-[")
  })

  test("the status dot keeps size-1/4 and the rim sits 2px outside it", () => {
    const out = html(<Avatar alt="Ada" status="away">A</Avatar>)
    expect(out).toMatch(/data-slot="avatar-status"[^>]*class="[^"]*size-1\/4[^"]*min-h-2/)
    expect(out).toContain("-inset-2xs")
    expect(out).not.toMatch(/data-slot="avatar-status"[^>]*p-2xs/)
  })

  test("with alt empty the status is still named, and the initials stay hidden", () => {
    const out = html(<Avatar alt="" status="away">AL</Avatar>)
    expect(out).not.toMatch(/data-slot="avatar"[^>]*aria-hidden/)
    expect(out).toMatch(/data-slot="avatar-fallback"[^>]*aria-hidden="true"/)
    expect(out).toContain('<span class="sr-only">Away</span>')
    expect(html(<Avatar alt="">AL</Avatar>)).toContain('aria-hidden="true"')
  })

  test("the away dot has a border-warning edge, since the warning fill is under 3:1 on light surfaces", () => {
    expect(html(<Avatar alt="Ada" status="away">A</Avatar>)).toContain("border-border-warning")
  })

  test("shape square and sizes xs and xl", () => {
    expect(avatarVariants({ shape: "square" })).toContain("rounded-element")
    expect(avatarVariants({})).toContain("rounded-full")
    expect(avatarVariants({ size: "xs" })).toContain("size-5")
    expect(avatarVariants({ size: "xl" })).toContain("size-12")
  })
})
