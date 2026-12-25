import { describe, expect, test } from "vitest"

import spec from "../../../components/button.spec.json"
import * as R from "@/registry/werewolf/ui/card"
import { Alert } from "@/registry/werewolf/ui/alert"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { EmptyState } from "@/registry/werewolf/ui/empty-state"
import { Kbd, KbdGroup } from "@/registry/werewolf/ui/kbd"
import { Link } from "@/registry/werewolf/ui/link"
import { Separator } from "@/registry/werewolf/ui/separator"
import { Spinner } from "@/registry/werewolf/ui/spinner"
import { Alert as NgAlert } from "@/registry/werewolf/angular/ui/alert"
import { Button as NgButton } from "@/registry/werewolf/angular/ui/button"
import { sameAsReact } from "./helpers/from-react"
import { mount, ng } from "./helpers/parity"

const icon = (name: string) => <svg data-icon={name} />

describe("Button", () => {
  for (const variant of spec.props.variant.values as ["solid"])
    for (const size of spec.props.size.values as ["md"])
      test(`${variant} ${size}`, async () => {
        await sameAsReact(<Button variant={variant} size={size}>Save</Button>)
      })

  test.each([
    { iconOnly: true, "aria-label": "Add" },
    { iconOnly: true, shape: "circle", "aria-label": "Add" },
    { fullWidth: true },
    { disabled: true },
    { type: "submit" },
    { className: "rounded-full" },
    { loading: true },
    { loading: true, loadingText: "Saving" },
    { loadingText: "Saving" },
    { loading: true, iconOnly: true, "aria-label": "Add" },
    { "data-slot": "mine" },
  ])("%o", async (props) => {
    await sameAsReact(<Button {...(props as object)}>Save</Button>)
  })

  test("icons on both sides, loading with a leading icon", async () => {
    for (const loading of [false, true]) await sameAsReact(<Button leadingIcon={icon("lead")} trailingIcon={icon("trail")} loading={loading}>Save</Button>)
  })

  test("asChild is both on one tag", async () => {
    const { angular } = await sameAsReact(<Button asChild variant="secondary"><a href="/docs">Docs</a></Button>)
    expect(angular).toMatch(/^<a /)
  })

  test("a loading button ignores presses", () => {
    for (const [loading, presses] of [[true, 0], [false, 1]] as const) {
      const calls: Event[] = []
      const fixture = mount(ng([NgButton], '<button wwButton [loading]="loading" (click)="press($event)">Save</button>', { loading, press: (event: Event) => calls.push(event) }))
      fixture.nativeElement.querySelector("button").click()
      expect(calls).toHaveLength(presses)
      fixture.destroy()
    }
  })
})

describe("Badge", () => {
  for (const variant of ["default", "accent", "destructive", "success", "warning", "info", "outline", "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"] as const)
    for (const size of ["sm", "md"] as const)
      test(`${variant} ${size}`, async () => {
        await sameAsReact(<Badge variant={variant} size={size}>New</Badge>)
      })
  test("a dot with a label, a named dot alone with a ring, and a decorative dot", async () => {
    await sameAsReact(<Badge variant="success" dot>Live</Badge>)
    await sameAsReact(<Badge variant="accent" dot ring aria-label="Unread" />)
    await sameAsReact(<Badge dot />)
  })
})

describe("Card", () => {
  for (const variant of ["outline", "sunken", "glass"] as const)
    for (const size of ["sm", "md"] as const)
      test(`${variant} ${size} with every part`, async () => {
        await sameAsReact(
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
        )
      })
})

describe("Kbd", () => {
  test("sizes, a class of yours and a group", async () => {
    for (const size of ["sm", "md"] as const) await sameAsReact(<Kbd size={size}>K</Kbd>)
    await sameAsReact(<Kbd className="text-text-primary">K</Kbd>)
    await sameAsReact(<KbdGroup className="gap-sm" />)
  })
})

describe("EmptyState", () => {
  test("text, templates and a name of its own", async () => {
    await sameAsReact(<EmptyState title="No files" description="Upload one to start." />)
    await sameAsReact(<EmptyState title="No files" icon={<svg />} description={<strong>Upload</strong>} action={<a>Add</a>} />)
    await sameAsReact(<EmptyState title="No files" aria-label="Files" id="files" />)
  })
})

describe("Spinner", () => {
  for (const tone of ["secondary", "accent", "current"] as const)
    for (const size of ["sm", "md", "lg"] as const)
      test(`${tone} ${size}`, async () => {
        const { angular, react } = await sameAsReact(<Spinner tone={tone} size={size} label="Loading comments" />)
        const width = (html: string) => /width="(\d+)"/.exec(html)![1]
        expect(width(angular)).toBe(width(react))
      })
})

describe("Separator", () => {
  test.each([{}, { orientation: "vertical" }, { decorative: false, orientation: "vertical" }, { decorative: false }, { label: "or" }, { className: "my-lg" }] as const)("%o", async (props) => {
    await sameAsReact(<Separator {...props} />)
  })
})

describe("Alert", () => {
  for (const variant of ["info", "success", "warning", "danger"] as const)
    test(variant, async () => {
      await sameAsReact(<Alert variant={variant} title="Saved">Body</Alert>)
    })
  test("dismissible with an action and nothing in its body", async () => {
    await sameAsReact(<Alert title="Saved" action={<a>Undo</a>} dismissible dismissLabel="Dismiss" onDismiss={() => {}} />)
  })
  test("the close button sends (dismiss), and the title is no native tooltip", () => {
    const calls: number[] = []
    const { nativeElement } = mount(ng([NgAlert], '<ww-alert title="Saved" hideIcon dismissible dismissLabel="Dismiss" (dismiss)="gone()" />', { gone: () => calls.push(1) }))
    nativeElement.querySelector('[data-slot="alert-close"]').click()
    expect(calls).toEqual([1])
    expect(nativeElement.querySelector("[title], [data-slot=alert-icon]")).toBeNull()
  })
})

describe("Link", () => {
  test.each([{ href: "/docs" }, { href: "/docs", variant: "subtle" }, { href: "https://example.com", external: true, target: "_blank" }] as const)("%o", async (props) => {
    const { angular } = await sameAsReact(<Link {...props}>Docs</Link>)
    if ("target" in props) expect(angular).toContain('rel="noopener noreferrer"')
  })
})
