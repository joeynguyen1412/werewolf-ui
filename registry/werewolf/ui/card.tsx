import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/card.spec.json. Compound parts each carry their own token classes.

const cardClassName =
  "group/card relative flex flex-col rounded-container border border-transparent bg-background-surface [--ring-offset-color:var(--color-background-surface)] font-sans text-text-primary shadow-panel"

// outline is the default sculpted panel (borderless obsidian/ceramic with top specular, border-transparent for forced-colors).
// sunken is a recessed well; glass is translucent chrome over neutral UI surfaces.
const cardVariantClassNames = {
  outline: "",
  sunken: "border border-border bg-background-sunken shadow-inset [--ring-offset-color:var(--color-background-sunken)]",
  glass: "material-chrome shadow-med",
} as const

type CardVariant = keyof typeof cardVariantClassNames
type CardSize = "sm" | "md"

// A grid so CardAction can sit top right, next to title and description.
// One column; CardAction's col-start-2 adds an implicit auto column only when it is there.
const cardHeaderClassName = "grid auto-rows-min grid-cols-1 items-start gap-sm p-xl group-data-dense/card:p-lg"

const cardTitleClassName = "text-md font-medium tracking-body text-text-primary"

const cardDescriptionClassName = "text-sm text-text-secondary"

const cardActionClassName = "col-start-2 row-span-2 row-start-1 self-start justify-self-end"

// The header already pads spacing-xl, so content has no top padding of its own (two would make a 48px gap). In a card
// without a header the first part gets spacing-xl back, so content never touches the top edge.
// The small size (dense dashboards) swaps spacing-xl for spacing-lg on every part, read from the Card's data-dense.
const cardContentClassName =
  "px-xl pb-xl first:pt-xl group-data-dense/card:px-lg group-data-dense/card:pb-lg group-data-dense/card:first:pt-lg"

const cardFooterClassName =
  "flex items-center gap-sm px-xl pb-xl first:pt-xl group-data-dense/card:px-lg group-data-dense/card:pb-lg group-data-dense/card:first:pt-lg"

// A full-bleed image (or video) at the top: it meets the border and takes the card's top corners.
const cardMediaClassName =
  "overflow-hidden first:rounded-t-[calc(var(--radius-container)-1px)] [&>img]:block [&>img]:w-full [&>img]:object-cover [&>video]:block [&>video]:w-full"

type CardProps = React.ComponentProps<"div"> & {
  /** outline on the page (default), sunken as a well. */
  variant?: CardVariant
  /** Padding: md is spacing-xl, sm is spacing-lg for dense dashboards. */
  size?: CardSize
}

function Card({ className, variant = "outline", size = "md", ...props }: CardProps) {
  return (
    <div
      data-slot="card"
      data-variant={variant}
      data-size={size}
      data-dense={size === "sm" ? "" : undefined}
      className={cn(cardClassName, cardVariantClassNames[variant], className)}
      {...props}
    />
  )
}

function CardMedia({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-media" className={cn(cardMediaClassName, className)} {...props} />
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn(cardHeaderClassName, className)} {...props} />
}

function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 data-slot="card-title" className={cn(cardTitleClassName, className)} {...props} />
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="card-description" className={cn(cardDescriptionClassName, className)} {...props} />
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-action" className={cn(cardActionClassName, className)} {...props} />
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn(cardContentClassName, className)} {...props} />
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-footer" className={cn(cardFooterClassName, className)} {...props} />
}

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
  CardContent,
  CardFooter,
  CardMedia,
  cardClassName,
  cardVariantClassNames,
  cardMediaClassName,
  cardHeaderClassName,
  cardTitleClassName,
  cardDescriptionClassName,
  cardActionClassName,
  cardContentClassName,
  cardFooterClassName,
  type CardProps,
}
