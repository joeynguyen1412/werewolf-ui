import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import spec from "../../../components/card.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  cardActionClassName,
  cardClassName,
  cardContentClassName,
  cardDescriptionClassName,
  cardFooterClassName,
  cardHeaderClassName,
  cardTitleClassName,
} from "@/registry/werewolf/ui/card"

const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const classesOf = (markup: string) => new Set(markup.match(/class="([^"]*)"/)?.[1].split(" "))
const cardSpec = spec as ComponentSpec

const allTokenClasses = () =>
  new Set(
    [
      cardClassName,
      cardHeaderClassName,
      cardTitleClassName,
      cardDescriptionClassName,
      cardActionClassName,
      cardContentClassName,
      cardFooterClassName,
    ]
      .join(" ")
      .split(/\s+/)
  )

describe("Card", () => {
  test("renders the compound anatomy with data-slots", () => {
    const out = html(
      <Card>
        <CardHeader>
          <CardTitle>Project</CardTitle>
          <CardDescription>Last edited recently.</CardDescription>
        </CardHeader>
        <CardContent>Body</CardContent>
        <CardFooter>Actions</CardFooter>
      </Card>
    )
    expect(out).toContain('data-slot="card"')
    expect(out).toContain('data-slot="card-header"')
    expect(out).toContain('data-slot="card-title"')
    expect(out).toContain('data-slot="card-description"')
    expect(out).toContain('data-slot="card-content"')
    expect(out).toContain('data-slot="card-footer"')
    expect(out).toContain(">Project</h3>")
    expect(out).toContain(">Body</div>")
  })

  test("CardAction sits top right of the header, with the card-action data-slot", () => {
    const out = html(
      <CardHeader>
        <CardTitle>Project</CardTitle>
        <CardAction>Share</CardAction>
      </CardHeader>
    )
    expect(out).toContain('data-slot="card-action"')
    const header = cardHeaderClassName.split(/\s+/)
    expect(header).toContain("grid-cols-1")
    expect(header.some((c) => c.includes("["))).toBe(false)
    expect(cardActionClassName.split(/\s+/)).toContain("col-start-2")
  })

  test("content and footer have no top padding after the header, the header already spaces them", () => {
    for (const c of [cardContentClassName, cardFooterClassName]) {
      expect(c.split(/\s+/).some((x) => /^(p|pt|py)-/.test(x) && x !== "pt-0"), c).toBe(false)
    }
  })

  test("content or footer as the first child (no header) gets spacing-xl on top", () => {
    for (const c of [cardContentClassName, cardFooterClassName]) {
      expect(c.split(/\s+/), c).toContain("first:pt-xl")
    }
  })

  test("root is relative so a stretched link can cover it", () => {
    expect(classesOf(html(<Card>x</Card>)).has("relative")).toBe(true)
  })

  test("className overrides the conflicting class instead of stacking", () => {
    const classes = classesOf(html(<Card className="rounded-full">x</Card>))
    expect(classes.has("rounded-full")).toBe(true)
    expect(classes.has("rounded-container")).toBe(false)
  })

  test("uses a sculpted panel shadow and border-transparent for forced-colors", () => {
    const classes = allTokenClasses()
    expect(classes.has("border")).toBe(true)
    expect(classes.has("border-transparent")).toBe(true)
    expect(classes.has("shadow-panel")).toBe(true)
  })
})

describe("Card matches components/card.spec.json", () => {
  test("applies every bound token across compound parts", () => {
    const classes = allTokenClasses()
    const missing = bindingsFor(cardSpec, {})
      .filter((b) => !classes.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })
})
