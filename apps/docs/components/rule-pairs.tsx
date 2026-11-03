import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Card, CardContent } from "@/registry/werewolf/ui/card"

/** The design skill rules that the docs page shows as a rendered pair: the right way, then the one to avoid. */
export type RulePairId = "rule-gaps" | "rule-nesting" | "rule-metrics" | "rule-ring"

// Titles inside the pairs are paragraphs, not headings: they are pictures of a screen, not part of the page outline.
const title = "text-sm font-medium text-text-primary"
const description = "text-sm text-text-secondary"

function Gaps({ good }: { good: boolean }) {
  if (good)
    return (
      <div className="flex flex-col items-start gap-lg">
        <div className="flex flex-col gap-xs">
          <p className={title}>Webhooks</p>
          <p className={description}>Send events to your server.</p>
        </div>
        <Button size="sm" variant="secondary">
          Add endpoint
        </Button>
      </div>
    )
  return (
    <div className="flex flex-col items-start gap-md">
      <p className={title}>Webhooks</p>
      <p className={description}>Send events to your server.</p>
      <Button size="sm" variant="secondary">
        Add endpoint
      </Button>
    </div>
  )
}

function Nesting({ good }: { good: boolean }) {
  const body = <p className={description}>Every request is signed with this key.</p>
  return (
    <Card size="sm">
      <CardContent className="flex flex-col gap-md">
        <p className={title}>Signing key</p>
        {good ? (
          <div className="rounded-element bg-background-sunken px-lg py-md">{body}</div>
        ) : (
          <Card size="sm">
            <CardContent>{body}</CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  )
}

const METRICS = [
  ["Revenue", "$48k"],
  ["Orders", "1,204"],
  ["Refunds", "12"],
] as const

function Metrics({ good }: { good: boolean }) {
  if (good)
    return (
      <div className="grid grid-cols-3 rounded-container border border-border">
        {METRICS.map(([label, value], i) => (
          <div key={label} className={cn("flex flex-col gap-xs px-md py-sm", i > 0 && "border-s border-border")}>
            <p className="text-xs text-text-secondary">{label}</p>
            <p className={title}>{value}</p>
          </div>
        ))}
      </div>
    )
  return (
    <div className="grid grid-cols-3 gap-sm">
      {METRICS.map(([label, value]) => (
        <Card key={label} size="sm">
          <CardContent className="flex flex-col gap-xs">
            <p className="text-xs text-text-secondary">{label}</p>
            <p className={title}>{value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function Ring({ good }: { good: boolean }) {
  const plan = (name: string, price: string, featured: boolean) => (
    <Card key={name} size="sm" className={cn(!good && featured && "ring-2 ring-accent")}>
      <CardContent className="flex flex-col items-start gap-md">
        <div className="flex flex-col gap-xs">
          <div className="flex items-center gap-sm">
            <p className={title}>{name}</p>
            {good && featured && <Badge size="sm">Popular</Badge>}
          </div>
          <p className={description}>{price}</p>
        </div>
        <Button size="sm" variant={good && featured ? "solid" : "secondary"}>
          Choose
        </Button>
      </CardContent>
    </Card>
  )
  return <div className="grid grid-cols-2 gap-sm">{[plan("Starter", "$0", false), plan("Team", "$12", true)]}</div>
}

const PAIRS: Record<RulePairId, (props: { good: boolean }) => React.ReactNode> = {
  "rule-gaps": Gaps,
  "rule-nesting": Nesting,
  "rule-metrics": Metrics,
  "rule-ring": Ring,
}

/**
 * Two small panels with real components: the first follows the rule, the second breaks it. `text` holds one line per
 * panel ("Do: ..." then "Avoid: ..."); the Markdown version of the page prints those lines instead.
 */
export function RulePair({ id, text }: { id: RulePairId; text: string }) {
  const [good, bad] = text.split("\n")
  const Pair = PAIRS[id]
  return (
    <div data-slot="rule-pair" data-pair={id} className="grid gap-md md:grid-cols-2">
      {[
        [true, good],
        [false, bad],
      ].map(([isGood, caption]) => (
        <figure
          key={String(isGood)}
          data-good={isGood || undefined}
          className="flex flex-col gap-md rounded-container border border-border bg-background-page p-lg"
        >
          {/* A picture of a screen: hidden from screen readers and out of the tab order; the caption says it. */}
          <div inert aria-hidden="true" className="flex min-h-0 flex-1 flex-col justify-center">
            <Pair good={Boolean(isGood)} />
          </div>
          <figcaption className="text-xs text-text-secondary">{caption}</figcaption>
        </figure>
      ))}
    </div>
  )
}
