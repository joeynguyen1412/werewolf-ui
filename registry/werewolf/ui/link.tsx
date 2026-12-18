import * as React from "react"
import { Slot, Slottable } from "@radix-ui/react-slot"
import { IconExternalLink } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"

type LinkVariant = "default" | "subtle"
const linkClassName = [
  "inline-flex items-center gap-xs rounded-inner font-sans underline underline-offset-4",
  "transition-[color] duration-fast ease-standard outline-hidden focus-visible:focus-ring hover:text-text-primary",
  "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-icon-md",
].join(" ")
// The icon follows the link: accent next to accent text, secondary next to subtle text.
const linkColors: Record<LinkVariant, string> = {
  default: "text-text-accent [&_svg]:text-icon-accent",
  subtle: "text-text-secondary [&_svg]:text-icon-secondary",
}

type LinkProps = React.ComponentProps<"a"> & { variant?: LinkVariant; external?: boolean; asChild?: boolean }

function safeRel(target: string | undefined, ...values: (string | undefined)[]): string | undefined {
  const relationships = new Set(values.flatMap((value) => value?.split(/\s+/).filter(Boolean) ?? []))
  if (target?.toLowerCase() === "_blank") {
    relationships.add("noopener")
    relationships.add("noreferrer")
  }
  return relationships.size ? [...relationships].join(" ") : undefined
}

function composedLinkChild(children: React.ReactNode, target?: string, rel?: string): React.ReactElement<React.ComponentProps<"a">> {
  const child = React.Children.only(children)
  if (!React.isValidElement<React.ComponentProps<"a">>(child)) throw new Error("Link asChild requires a single link element")
  // The child's target wins when the slot merges props, so it also determines whether rel needs safe values.
  const childRel = safeRel(child.props.target ?? target, rel, child.props.rel)
  return React.cloneElement(child, { rel: childRel })
}

function Link({ className, variant = "default", external = false, asChild = false, target, rel, children, ...props }: LinkProps) {
  const Comp = asChild ? Slot : "a"
  const content = asChild ? composedLinkChild(children, target, rel) : children
  const relationship = asChild ? undefined : safeRel(target, rel)
  const icon = external ? <IconExternalLink size={16} aria-hidden="true" /> : null

  return (
    <Comp
      data-slot="link"
      data-variant={variant}
      data-external={external || undefined}
      target={target}
      rel={relationship}
      className={cn(linkClassName, linkColors[variant], className)}
      {...props}
    >
      <Slottable>{content}</Slottable>
      {icon}
    </Comp>
  )
}

export { Link, type LinkProps, type LinkVariant }
