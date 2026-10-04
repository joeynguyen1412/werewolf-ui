import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/card.spec.json. Compound parts each carry their own token classes.

const cardClassName =
  "flex flex-col rounded-container border border-border bg-background-surface font-sans text-text-primary"

const cardHeaderClassName = "flex flex-col gap-sm p-xl"

const cardTitleClassName = "text-lg font-medium text-text-primary"

const cardDescriptionClassName = "text-sm text-text-secondary"

const cardContentClassName = "p-xl pt-0"

const cardFooterClassName = "flex items-center gap-sm p-xl pt-0"

function Card({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card" className={cn(cardClassName, className)} {...props} />
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="cardHeader" className={cn(cardHeaderClassName, className)} {...props} />
}

function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 data-slot="cardTitle" className={cn(cardTitleClassName, className)} {...props} />
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="cardDescription" className={cn(cardDescriptionClassName, className)} {...props} />
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="cardContent" className={cn(cardContentClassName, className)} {...props} />
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="cardFooter" className={cn(cardFooterClassName, className)} {...props} />
}

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  cardClassName,
  cardHeaderClassName,
  cardTitleClassName,
  cardDescriptionClassName,
  cardContentClassName,
  cardFooterClassName,
}
