import { ChangeDetectionStrategy, Component, Directive, booleanAttribute, computed, input, model, numberAttribute } from "@angular/core"
import IconChevronLeft from "@tabler/icons-angular/icons/IconChevronLeft"
import IconChevronRight from "@tabler/icons-angular/icons/IconChevronRight"
import IconDots from "@tabler/icons-angular/icons/IconDots"

import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { StyledPart, type ClassValue } from "@/registry/werewolf/angular/lib/part"
import { buttonVariants } from "@/registry/werewolf/angular/ui/button"
import { cn } from "@/registry/werewolf/lib/utils"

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

@Directive({ selector: "ul[wwPaginationContent]", host: { "data-slot": "pagination-content" } })
export class PaginationContent extends StyledPart {
  protected readonly base = paginationContentClassName
}

@Directive({ selector: "li[wwPaginationItem]", host: { "data-slot": "pagination-item" } })
export class PaginationItem {}

const LINK_HOST = {
  "data-slot": "pagination-link",
  "[attr.type]": "href() === undefined ? 'button' : null",
  // A disabled link has no href, so it can't be followed, and says so with aria-disabled.
  "[attr.href]": "disabled() ? null : href()",
  "[attr.disabled]": "disabled() && href() === undefined ? '' : null",
  "[attr.aria-disabled]": "(disabled() && href() !== undefined) || null",
  "[attr.aria-current]": "isActive() ? 'page' : null",
}

/** On an `<a>` when the page has a URL, on a `<button>` otherwise: `<a wwPaginationLink href="?page=2">2</a>`. */
@Directive({ selector: "a[wwPaginationLink], button[wwPaginationLink]", host: LINK_HOST })
export class PaginationLink extends StyledPart {
  /** The current page: secondary look and aria-current. */
  readonly isActive = input(false, { transform: booleanAttribute })
  readonly disabled = input(false, { transform: booleanAttribute })
  /** A real link when the page has a URL, a button otherwise. */
  readonly href = input<string>()
  protected readonly base: () => ClassValue = () => paginationLinkVariants(this.isActive())
}

/** Its content replaces the word Previous, for a page in another language. */
@Component({
  selector: "a[wwPaginationPrevious], button[wwPaginationPrevious]",
  imports: [Icon],
  template: `<svg [wwIcon]="IconChevronLeft" size="16" class="rtl:rotate-180"></svg><ng-content>Previous</ng-content>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: LINK_HOST,
})
export class PaginationPrevious extends PaginationLink {
  protected override readonly base = () => [paginationLinkVariants(this.isActive()), paginationStepVariants(), "gap-xs"]
  protected readonly IconChevronLeft = IconChevronLeft
}

/** Its content replaces the word Next, for a page in another language. */
@Component({
  selector: "a[wwPaginationNext], button[wwPaginationNext]",
  imports: [Icon],
  template: `<ng-content>Next</ng-content><svg [wwIcon]="IconChevronRight" size="16" class="rtl:rotate-180"></svg>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: LINK_HOST,
})
export class PaginationNext extends PaginationLink {
  protected override readonly base = () => [paginationLinkVariants(this.isActive()), paginationStepVariants(), "gap-xs"]
  protected readonly IconChevronRight = IconChevronRight
}

/** Stands for the pages left out. Decorative: the page numbers around it say where the gap is. */
@Component({
  selector: "span[wwPaginationEllipsis]",
  imports: [Icon],
  template: `<svg [wwIcon]="IconDots" size="16"></svg>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-slot": "pagination-ellipsis", "aria-hidden": "true" },
})
export class PaginationEllipsis extends StyledPart {
  protected readonly base = paginationEllipsisClassName
  protected readonly IconDots = IconDots
}

/**
 * `<nav wwPagination [(page)]="page" pageCount="12"></nav>` draws the pages as buttons, or as links with getHref. Leave
 * out page and pageCount to put your own PaginationContent inside.
 */
@Component({
  selector: "nav[wwPagination]",
  imports: [PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious],
  template: `
    @let now = page();
    @let count = pageCount();
    @let url = getHref();
    @if (now === undefined || count === undefined) {
      <ng-content />
    } @else {
      <ul wwPaginationContent>
        <li wwPaginationItem>
          @if (url) {<a wwPaginationPrevious [disabled]="now <= 1" [href]="url(now - 1)"></a>} @else {<button wwPaginationPrevious [disabled]="now <= 1" (click)="page.set(now - 1)"></button>}
        </li>
        @for (item of items(); track item === "ellipsis" ? -$index : item) {
          <li wwPaginationItem>
            @if (item === "ellipsis") {
              <span wwPaginationEllipsis></span>
            } @else if (url) {
              <a wwPaginationLink [isActive]="item === now" [attr.aria-label]="'Page ' + item" [href]="url(item)">{{ item }}</a>
            } @else {
              <button wwPaginationLink [isActive]="item === now" [attr.aria-label]="'Page ' + item" (click)="page.set(item)">{{ item }}</button>
            }
          </li>
        }
        <li wwPaginationItem>
          @if (url) {<a wwPaginationNext [disabled]="now >= count" [href]="url(now + 1)"></a>} @else {<button wwPaginationNext [disabled]="now >= count" (click)="page.set(now + 1)"></button>}
        </li>
      </ul>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-slot": "pagination", "aria-label": "Pagination" },
})
export class Pagination {
  /** The current page, from 1: bind it with [(page)]. */
  readonly page = model<number>()
  readonly pageCount = input(undefined, { transform: (value: unknown) => (value === undefined ? undefined : numberAttribute(value)) })
  /** Pages shown on each side of the current one. */
  readonly siblingCount = input(1, { transform: numberAttribute })
  /** The URL of a page. With it, the pages are real links. */
  readonly getHref = input<(page: number) => string>()

  protected readonly items = computed(() => {
    const [page, count] = [this.page(), this.pageCount()]
    return page === undefined || count === undefined ? [] : paginationRange(page, count, this.siblingCount())
  })
}
