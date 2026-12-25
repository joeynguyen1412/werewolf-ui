import { Directive, input } from "@angular/core"

import { StyledPart } from "@/registry/werewolf/angular/lib/part"

// Token bindings mirror components/card.spec.json. Compound parts each carry their own token classes.

export const cardClassName =
  "group/card relative flex flex-col rounded-container border border-transparent bg-background-surface [--ring-offset-color:var(--color-background-surface)] font-sans text-text-primary shadow-panel"

// outline is the default sculpted panel (borderless obsidian/ceramic with top specular, border-transparent for forced-colors).
// sunken is a recessed well; glass is translucent chrome over neutral UI surfaces.
export const cardVariantClassNames = {
  outline: "",
  sunken: "border border-border bg-background-sunken shadow-inset [--ring-offset-color:var(--color-background-sunken)]",
  glass: "material-chrome shadow-med",
} as const

export type CardVariant = keyof typeof cardVariantClassNames

export type CardSize = "sm" | "md"

// A grid so CardAction can sit top right, next to title and description.
// One column; CardAction's col-start-2 adds an implicit auto column only when it is there.
export const cardHeaderClassName = "grid auto-rows-min grid-cols-1 items-start gap-sm p-xl group-data-dense/card:p-lg"

export const cardTitleClassName = "text-md font-medium tracking-body text-text-primary"

export const cardDescriptionClassName = "text-sm text-text-secondary"

export const cardActionClassName = "col-start-2 row-span-2 row-start-1 self-start justify-self-end"

// The header already pads spacing-xl, so content has no top padding of its own (two would make a 48px gap). In a card
// without a header the first part gets spacing-xl back, so content never touches the top edge.
// The small size (dense dashboards) swaps spacing-xl for spacing-lg on every part, read from the Card's data-dense.
export const cardContentClassName =
  "px-xl pb-xl first:pt-xl group-data-dense/card:px-lg group-data-dense/card:pb-lg group-data-dense/card:first:pt-lg"

export const cardFooterClassName =
  "flex items-center gap-sm px-xl pb-xl first:pt-xl group-data-dense/card:px-lg group-data-dense/card:pb-lg group-data-dense/card:first:pt-lg"

// A full-bleed image (or video) at the top: it meets the border and takes the card's top corners.
export const cardMediaClassName =
  "overflow-hidden first:rounded-t-[calc(var(--radius-container)-1px)] [&>img]:block [&>img]:w-full [&>img]:object-cover [&>video]:block [&>video]:w-full"

@Directive({
  selector: "[wwCard]",
  host: { "data-slot": "card", "[attr.data-variant]": "variant()", "[attr.data-size]": "size()", "[attr.data-dense]": "size() === 'sm' ? '' : null" },
})
export class Card extends StyledPart {
  /** outline on the page (default), sunken as a well, glass over neutral surfaces. */
  readonly variant = input<CardVariant>("outline")
  /** Padding: md is spacing-xl, sm is spacing-lg for dense dashboards. */
  readonly size = input<CardSize>("md")
  protected readonly base = () => [cardClassName, cardVariantClassNames[this.variant()]]
}

@Directive({ selector: "[wwCardHeader]", host: { "data-slot": "card-header" } })
export class CardHeader extends StyledPart {
  protected readonly base = cardHeaderClassName
}

/** On the heading level the page needs: `<h3 wwCardTitle>`. */
@Directive({ selector: "[wwCardTitle]", host: { "data-slot": "card-title" } })
export class CardTitle extends StyledPart {
  protected readonly base = cardTitleClassName
}

@Directive({ selector: "[wwCardDescription]", host: { "data-slot": "card-description" } })
export class CardDescription extends StyledPart {
  protected readonly base = cardDescriptionClassName
}

@Directive({ selector: "[wwCardAction]", host: { "data-slot": "card-action" } })
export class CardAction extends StyledPart {
  protected readonly base = cardActionClassName
}

@Directive({ selector: "[wwCardContent]", host: { "data-slot": "card-content" } })
export class CardContent extends StyledPart {
  protected readonly base = cardContentClassName
}

@Directive({ selector: "[wwCardMedia]", host: { "data-slot": "card-media" } })
export class CardMedia extends StyledPart {
  protected readonly base = cardMediaClassName
}

@Directive({ selector: "[wwCardFooter]", host: { "data-slot": "card-footer" } })
export class CardFooter extends StyledPart {
  protected readonly base = cardFooterClassName
}
