import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
// The ssr entry needs no React context, so Breadcrumb stays usable in Server Components (DESIGN.md 9.1).
import { IconChevronRight, IconDots } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/breadcrumb.spec.json. The path to the current page: ancestors are links in
// secondary text, the current page is primary text, a caret between them.
const breadcrumbListClassName = "flex flex-wrap items-center gap-sm font-sans text-sm text-text-secondary"

const breadcrumbItemClassName = "inline-flex items-center gap-xs"

// Underlined on hover, since the link color alone is close to the text around it. The underline is always drawn in a
// transparent color and fades in with the text, so it does not appear in one frame. Not transition-colors: it would
// fade the focus ring in from the text color.
const breadcrumbLinkClassName = [
  "rounded-inner text-text-secondary underline decoration-transparent underline-offset-4",
  "transition-[color,text-decoration-color] duration-fast ease-standard",
  "outline-hidden hover:text-text-primary hover:decoration-current focus-visible:focus-ring",
].join(" ")

const breadcrumbPageClassName = "text-text-primary"

// The caret turns around in a right-to-left page, so it still points from the parent to the child.
const breadcrumbSeparatorClassName = "flex items-center text-icon-secondary [&_svg]:rtl:rotate-180"

const breadcrumbEllipsisClassName = "flex size-6 items-center justify-center text-icon-secondary"

// Named Breadcrumb unless aria-label says otherwise.
function Breadcrumb({ ...props }: React.ComponentProps<"nav">) {
  return <nav data-slot="breadcrumb" aria-label="Breadcrumb" {...props} />
}

function BreadcrumbList({ className, ...props }: React.ComponentProps<"ol">) {
  return <ol data-slot="breadcrumb-list" className={cn(breadcrumbListClassName, className)} {...props} />
}

function BreadcrumbItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-slot="breadcrumb-item" className={cn(breadcrumbItemClassName, className)} {...props} />
}

// asChild renders the app's own link component (a router link) with the same look.
function BreadcrumbLink({ className, asChild = false, ...props }: React.ComponentProps<"a"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "a"
  return <Comp data-slot="breadcrumb-link" className={cn(breadcrumbLinkClassName, className)} {...props} />
}

// The page the user is on: text, not a link.
function BreadcrumbPage({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="breadcrumb-page" aria-current="page" className={cn(breadcrumbPageClassName, className)} {...props} />
}

// Decorative: the list already tells screen readers where one step ends.
function BreadcrumbSeparator({ className, children, ...props }: React.ComponentProps<"li">) {
  return (
    <li data-slot="breadcrumb-separator" role="presentation" aria-hidden="true" className={cn(breadcrumbSeparatorClassName, className)} {...props}>
      {children ?? <IconChevronRight size={16} />}
    </li>
  )
}

// Stands for the steps left out of a long path. Put it in a DropdownMenuTrigger to list them; the trigger takes the
// name.
function BreadcrumbEllipsis({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span data-slot="breadcrumb-ellipsis" aria-hidden="true" className={cn(breadcrumbEllipsisClassName, className)} {...props}>
      <IconDots size={16} />
    </span>
  )
}

export {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  breadcrumbEllipsisClassName,
  breadcrumbItemClassName,
  breadcrumbLinkClassName,
  breadcrumbListClassName,
  breadcrumbPageClassName,
  breadcrumbSeparatorClassName,
}
