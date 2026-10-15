import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/card.spec.json. Compound parts each carry their own token classes.

const cardClassName =
  "relative flex flex-col rounded-container border border-border bg-background-surface [--ring-offset-color:var(--color-background-surface)] font-sans text-text-primary"

// A grid so CardAction can sit top right, next to title and description.
// One column; CardAction's col-start-2 adds an implicit auto column only when it is there.
const cardHeaderClassName = "grid auto-rows-min grid-cols-1 items-start gap-sm p-xl"

const cardTitleClassName = "text-md font-medium text-text-primary"

const cardDescriptionClassName = "text-sm text-text-secondary"

const cardActionClassName = "col-start-2 row-span-2 row-start-1 self-start justify-self-end"

// No top padding after the header (it already has spacing-xl; two paddings would make a 48px gap).
// first:pt-xl covers a card without a header, so content never touches the top border.
const cardContentClassName = "px-xl pb-xl first:pt-xl"

const cardFooterClassName = "flex items-center gap-sm px-xl pb-xl first:pt-xl"

function Card({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card" className={cn(cardClassName, className)} {...props} />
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
  cardClassName,
  cardHeaderClassName,
  cardTitleClassName,
  cardDescriptionClassName,
  cardActionClassName,
  cardContentClassName,
  cardFooterClassName,
}
