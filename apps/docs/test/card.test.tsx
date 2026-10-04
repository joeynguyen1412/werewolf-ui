import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import spec from "../../../components/card.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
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
    expect(out).toContain('data-slot="cardHeader"')
    expect(out).toContain('data-slot="cardTitle"')
    expect(out).toContain('data-slot="cardDescription"')
    expect(out).toContain('data-slot="cardContent"')
    expect(out).toContain('data-slot="cardFooter"')
    expect(out).toContain(">Project</h3>")
    expect(out).toContain(">Body</div>")
  })

  test("className overrides the conflicting class instead of stacking", () => {
    const classes = classesOf(html(<Card className="rounded-full">x</Card>))
    expect(classes.has("rounded-full")).toBe(true)
    expect(classes.has("rounded-container")).toBe(false)
  })

  test("uses a border, not a shadow", () => {
    const classes = allTokenClasses()
    expect(classes.has("border")).toBe(true)
    expect(classes.has("border-border")).toBe(true)
    expect([...classes].some((c) => c.startsWith("shadow-"))).toBe(false)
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
