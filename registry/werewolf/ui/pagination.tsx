import * as React from "react"
// The ssr entry needs no React context, so Pagination with getHref stays usable in Server Components (DESIGN.md 9.1).
import { CaretLeftIcon, CaretRightIcon, DotsThreeIcon } from "@phosphor-icons/react/ssr"

import { cn } from "@/registry/werewolf/lib/utils"
import { buttonVariants } from "@/registry/werewolf/ui/button"

// Token bindings mirror components/pagination.spec.json. Page links look like sm Buttons: ghost for every page,
// secondary (border and surface fill) for the current one, so it stands out by more than color.
const paginationContentClassName = "flex flex-wrap items-center gap-xs"

const paginationLinkClassName = "min-w-(--size-element-sm) px-sm tabular-nums"

const paginationEllipsisClassName = "flex h-element-sm min-w-(--size-element-sm) items-center justify-center text-icon-secondary"

const paginationLinkVariants = (current: boolean) => cn(buttonVariants({ variant: current ? "secondary" : "ghost", size: "sm" }), paginationLinkClassName)

const paginationStepVariants = () => cn(buttonVariants({ variant: "ghost", size: "sm" }))

/**
 * The pages to show: the first and last, the current one with siblingCount on each side, and "ellipsis" for each run
 * left out. The list keeps the same length while the current page moves, so the links don't jump.
 */
function paginationRange(page: number, pageCount: number, siblingCount = 1): (number | "ellipsis")[] {
  const range = (from: number, to: number) => Array.from({ length: Math.max(to - from + 1, 0) }, (_, i) => from + i)
  const start = Math.max(Math.min(page - siblingCount, pageCount - siblingCount * 2 - 2), 3)
  const end = Math.min(Math.max(page + siblingCount, siblingCount * 2 + 3), pageCount - 2)
  return [
    1,
    ...(start > 3 ? ["ellipsis" as const] : pageCount - 1 > 2 ? [2] : []),
    ...range(start, end),
    ...(end < pageCount - 2 ? ["ellipsis" as const] : pageCount - 1 > 1 ? [pageCount - 1] : []),
    ...(pageCount > 1 ? [pageCount] : []),
  ]
}

function PaginationContent({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="pagination-content" className={cn(paginationContentClassName, className)} {...props} />
}

function PaginationItem({ ...props }: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />
}

type PaginationLinkProps = {
  /** The current page: secondary look and aria-current. */
  isActive?: boolean
  disabled?: boolean
  className?: string
  children?: React.ReactNode
} & (
  | (Omit<React.ComponentProps<"a">, "href"> & { href: string })
  | (Omit<React.ComponentProps<"button">, "type" | "disabled"> & { href?: undefined })
)

// A real link when the page has a URL, a button that calls back otherwise. A disabled link has no href, so it can't be
// followed, and says so with aria-disabled.
function PaginationLink({ isActive = false, disabled = false, className, ...props }: PaginationLinkProps) {
  const current = isActive ? ("page" as const) : undefined
  const classes = cn(paginationLinkVariants(isActive), className)
  if (props.href !== undefined) {
    const { href, ...rest } = props
    return (
      <a
        data-slot="pagination-link"
        aria-current={current}
        className={classes}
        {...rest}
        href={disabled ? undefined : href}
        aria-disabled={disabled || undefined}
      />
    )
  }
  return (
    <button
      type="button"
      data-slot="pagination-link"
      aria-current={current}
      className={classes}
      {...(props as React.ComponentProps<"button">)}
      disabled={disabled}
    />
  )
}

type StepProps = PaginationLinkProps

function PaginationPrevious({ className, children = "Previous", ...props }: StepProps) {
  return (
    <PaginationLink {...(props as PaginationLinkProps)} className={cn(paginationStepVariants(), "gap-xs", className)}>
      <CaretLeftIcon size={16} weight="regular" className="rtl:rotate-180" />
      {children}
    </PaginationLink>
  )
}

function PaginationNext({ className, children = "Next", ...props }: StepProps) {
  return (
    <PaginationLink {...(props as PaginationLinkProps)} className={cn(paginationStepVariants(), "gap-xs", className)}>
      {children}
      <CaretRightIcon size={16} weight="regular" className="rtl:rotate-180" />
    </PaginationLink>
  )
}

// Stands for the pages left out. Decorative: the page numbers around it say where the gap is.
function PaginationEllipsis({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span data-slot="pagination-ellipsis" aria-hidden="true" className={cn(paginationEllipsisClassName, className)} {...props}>
      <DotsThreeIcon size={16} weight="regular" />
    </span>
  )
}

type PaginationProps = Omit<React.ComponentProps<"nav">, "children"> &
  (
    | {
        /** The current page, from 1. */
        page: number
        pageCount: number
        /** Without getHref the pages are buttons, and a press passes their number here. */
        onPageChange?: (page: number) => void
        /** Pages shown on each side of the current one. */
        siblingCount?: number
        /** The URL of a page. With it, the pages are real links. */
        getHref?: (page: number) => string
        children?: undefined
      }
    | {
        page?: undefined
        pageCount?: undefined
        onPageChange?: undefined
        siblingCount?: undefined
        getHref?: undefined
        /** PaginationContent with your own items, instead of page and pageCount. */
        children: React.ReactNode
      }
  )

function Pagination({ page, pageCount, onPageChange, siblingCount = 1, getHref, children, ...props }: PaginationProps) {
  const to = (target: number) =>
    getHref ? { href: getHref(target) } : { onClick: onPageChange ? () => onPageChange(target) : undefined }
  return (
    <nav data-slot="pagination" aria-label="Pagination" {...props}>
      {pageCount === undefined || page === undefined ? (
        children
      ) : (
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious disabled={page <= 1} {...to(page - 1)} />
          </PaginationItem>
          {paginationRange(page, pageCount, siblingCount).map((item, i) => (
            <PaginationItem key={item === "ellipsis" ? -i : item}>
              {item === "ellipsis" ? (
                <PaginationEllipsis />
              ) : (
                <PaginationLink isActive={item === page} aria-label={`Page ${item}`} {...to(item)}>
                  {item}
                </PaginationLink>
              )}
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext disabled={page >= pageCount} {...to(page + 1)} />
          </PaginationItem>
        </PaginationContent>
      )}
    </nav>
  )
}

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  paginationContentClassName,
  paginationEllipsisClassName,
  paginationLinkVariants,
  paginationRange,
  paginationStepVariants,
  type PaginationLinkProps,
  type PaginationProps,
}
