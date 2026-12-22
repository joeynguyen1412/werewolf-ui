import { describe, expect, test } from "vitest"

import { Alert as ReactAlert } from "@/registry/werewolf/ui/alert"
import { EmptyState as ReactEmptyState } from "@/registry/werewolf/ui/empty-state"
import { Link as ReactLink } from "@/registry/werewolf/ui/link"
import { Separator as ReactSeparator } from "@/registry/werewolf/ui/separator"
import { Spinner as ReactSpinner } from "@/registry/werewolf/ui/spinner"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

describe("EmptyState", () => {
  const imp = ui("empty-state", "EmptyState")
  test("title and description as props", async () => {
    await expectParity(<ReactEmptyState title="No files" description="Upload one to start." />, sv(imp, `<EmptyState title="No files" description="Upload one to start." />`))
  })
  test("icon, description and action as snippets", async () => {
    await expectParity(
      <ReactEmptyState title="No files" icon={<svg />} description={<b>Upload</b>} action={<button>Add</button>} />,
      sv(imp, `<EmptyState title="No files">
  {#snippet icon()}<svg></svg>{/snippet}
  {#snippet description()}<b>Upload</b>{/snippet}
  {#snippet action()}<button>Add</button>{/snippet}
</EmptyState>`),
    )
  })
  test("aria-label replaces the title reference", async () => {
    await expectParity(<ReactEmptyState title="No files" aria-label="Files" />, sv(imp, `<EmptyState title="No files" aria-label="Files" />`))
  })
})

describe("Spinner", () => {
  const imp = ui("spinner", "Spinner")
  for (const tone of ["secondary", "accent", "current"] as const)
    for (const size of ["sm", "md", "lg"] as const)
      test(`${tone} ${size}`, async () => {
        await expectParity(<ReactSpinner tone={tone} size={size} label="Loading comments" />, sv(imp, `<Spinner tone="${tone}" size="${size}" label="Loading comments" />`))
      })
  test("draws the icon at the React size", async () => {
    const { svelte, react } = await expectParity(<ReactSpinner size="lg" />, sv(imp, `<Spinner size="lg" />`))
    expect(svelte).toContain('width="24"')
    expect(react).toContain('width="24"')
  })
})

describe("Separator", () => {
  const imp = ui("separator", "Separator")
  test.each([
    [{}, ``],
    [{ orientation: "vertical" }, `orientation="vertical"`],
    [{ decorative: false, orientation: "vertical" }, `decorative={false} orientation="vertical"`],
    [{ decorative: false }, `decorative={false}`],
    [{ label: "or" }, `label="or"`],
    [{ className: "my-lg" }, `class="my-lg"`],
  ] as const)("%o", async (reactProps, attrs) => {
    await expectParity(<ReactSeparator {...(reactProps as object)} />, sv(imp, `<Separator ${attrs} />`))
  })
})

describe("Alert", () => {
  const imp = ui("alert", "Alert")
  for (const variant of ["info", "success", "warning", "danger"] as const)
    test(variant, async () => {
      await expectParity(<ReactAlert variant={variant} title="Saved">Body</ReactAlert>, sv(imp, `<Alert variant="${variant}" title="Saved">Body</Alert>`))
    })
  test("dismissible with an action", async () => {
    await expectParity(
      <ReactAlert title="Saved" action={<a>Undo</a>} dismissible dismissLabel="Dismiss" onDismiss={() => {}} />,
      sv(imp, `<Alert title="Saved" dismissible dismissLabel="Dismiss">{#snippet action()}<a>Undo</a>{/snippet}</Alert>`),
    )
  })
  test("no icon", async () => {
    await expectParity(<ReactAlert title="Saved" icon={null} />, sv(imp, `<Alert title="Saved" hideIcon />`))
  })
  test("the close button calls onDismiss", async () => {
    const calls = { count: 0 }
    const { host, destroy } = await mountSvelte(
      sv(imp, `<Alert title="Saved" dismissible dismissLabel="Dismiss" onDismiss={() => calls.count++} />`, `let { calls }: { calls: { count: number } } = $props()`),
      { calls },
    )
    host.querySelector<HTMLButtonElement>('[data-slot="alert-close"]')!.click()
    expect(calls.count).toBe(1)
    destroy()
  })
})

describe("Link", () => {
  const imp = ui("link", "Link")
  test.each([
    [{ href: "/docs" }, `href="/docs"`],
    [{ href: "/docs", variant: "subtle" }, `href="/docs" variant="subtle"`],
    [{ href: "https://example.com", external: true, target: "_blank" }, `href="https://example.com" external target="_blank"`],
  ] as const)("%o", async (reactProps, attrs) => {
    const { svelte } = await expectParity(<ReactLink {...(reactProps as object)}>Docs</ReactLink>, sv(imp, `<Link ${attrs}>Docs</Link>`))
    if (attrs.includes("_blank")) expect(svelte).toContain('rel="noopener noreferrer"')
  })
})
