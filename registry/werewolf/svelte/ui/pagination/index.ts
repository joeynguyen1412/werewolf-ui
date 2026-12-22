import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

import { cn } from "@/registry/werewolf/lib/utils"
import { buttonVariants } from "@/registry/werewolf/svelte/ui/button"

export { default as Pagination } from "./Pagination.svelte"
export { default as PaginationContent } from "./PaginationContent.svelte"
export { default as PaginationItem } from "./PaginationItem.svelte"
export { default as PaginationLink } from "./PaginationLink.svelte"
export { default as PaginationPrevious } from "./PaginationPrevious.svelte"
export { default as PaginationNext } from "./PaginationNext.svelte"
export { default as PaginationEllipsis } from "./PaginationEllipsis.svelte"

// Token bindings mirror components/pagination.spec.json. Page links look like sm Buttons: ghost for every page,
// secondary (raised fill, low shadow and border) for the current one, so it stands out by more than color.
export const paginationContentClassName = "flex flex-wrap items-center gap-xs"

export const paginationLinkClassName = "min-w-(--size-element-sm) px-sm tabular-nums"

export const paginationEllipsisClassName = "flex h-element-sm min-w-(--size-element-sm) items-center justify-center text-icon-secondary"

export const paginationLinkVariants = (current: boolean) => cn(buttonVariants({ variant: current ? "secondary" : "ghost", size: "sm" }), paginationLinkClassName)

export const paginationStepVariants = () => cn(buttonVariants({ variant: "ghost", size: "sm" }))

/**
 * The pages to show: the first and last, the current one with siblingCount on each side, and "ellipsis" for each run
 * left out. The list keeps the same length while the current page moves, so the links don't jump.
 */
export function paginationRange(page: number, pageCount: number, siblingCount = 1): (number | "ellipsis")[] {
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

export interface PaginationProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** The current page, from 1. Without getHref the pages are buttons, and a press sets it (bind:page). */
  page?: number
  pageCount?: number
  /** Without getHref the pages are buttons, and a press passes their number here. */
  onPageChange?: (page: number) => void
  /** Pages shown on each side of the current one. */
  siblingCount?: number
  /** The URL of a page. With it, the pages are real links. */
  getHref?: (page: number) => string
  /** Your own PaginationContent, used when page and pageCount are left out. */
  children?: Snippet
}

export interface PaginationLinkProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "children"> {
  /** The current page: secondary look and aria-current. */
  isActive?: boolean
  disabled?: boolean
  /** A real link when the page has a URL, a button otherwise. */
  href?: string
  class?: ClassValue
  children?: Snippet
}

export interface PaginationPartProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "children"> {
  class?: ClassValue
  children?: Snippet
}
