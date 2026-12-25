import { ChangeDetectionStrategy, Component, Directive } from "@angular/core"
import IconChevronRight from "@tabler/icons-angular/icons/IconChevronRight"
import IconDots from "@tabler/icons-angular/icons/IconDots"

import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { StyledPart } from "@/registry/werewolf/angular/lib/part"

// Token bindings mirror components/breadcrumb.spec.json. The path to the current page: ancestors are links in
// secondary text, the current page is primary text, a caret between them.
export const breadcrumbListClassName = "flex flex-wrap items-center gap-sm font-sans text-sm text-text-secondary"

export const breadcrumbItemClassName = "inline-flex items-center gap-xs"

// Underlined on hover, since the link color alone is close to the text around it. The underline is always drawn in a
// transparent color and fades in with the text, so it does not appear in one frame. Not transition-colors: it would
// fade the focus ring in from the text color.
export const breadcrumbLinkClassName = [
  "rounded-inner text-text-secondary underline decoration-transparent underline-offset-4",
  "transition-[color,text-decoration-color] duration-fast ease-standard",
  "outline-hidden hover:text-text-primary hover:decoration-current focus-visible:focus-ring",
].join(" ")

export const breadcrumbPageClassName = "text-text-primary"

// The caret turns around in a right-to-left page, so it still points from the parent to the child.
export const breadcrumbSeparatorClassName = "flex items-center text-icon-secondary [&_svg]:rtl:rotate-180"

export const breadcrumbEllipsisClassName = "flex size-6 items-center justify-center text-icon-secondary"

/** `<nav wwBreadcrumb><ol wwBreadcrumbList>…</ol></nav>`. Named Breadcrumb unless aria-label says otherwise. */
@Directive({ selector: "nav[wwBreadcrumb]", host: { "data-slot": "breadcrumb", "aria-label": "Breadcrumb" } })
export class Breadcrumb {}

@Directive({ selector: "ol[wwBreadcrumbList]", host: { "data-slot": "breadcrumb-list" } })
export class BreadcrumbList extends StyledPart {
  protected readonly base = breadcrumbListClassName
}

@Directive({ selector: "li[wwBreadcrumbItem]", host: { "data-slot": "breadcrumb-item" } })
export class BreadcrumbItem extends StyledPart {
  protected readonly base = breadcrumbItemClassName
}

/** `<a wwBreadcrumbLink routerLink="/docs">Docs</a>` */
@Directive({ selector: "[wwBreadcrumbLink]", host: { "data-slot": "breadcrumb-link" } })
export class BreadcrumbLink extends StyledPart {
  protected readonly base = breadcrumbLinkClassName
}

/** The page the user is on: text, not a link. */
@Directive({ selector: "[wwBreadcrumbPage]", host: { "data-slot": "breadcrumb-page", "aria-current": "page" } })
export class BreadcrumbPage extends StyledPart {
  protected readonly base = breadcrumbPageClassName
}

/** Decorative: the list already tells screen readers where one step ends. Its content replaces the chevron. */
@Component({
  selector: "li[wwBreadcrumbSeparator]",
  imports: [Icon],
  template: `<ng-content><svg [wwIcon]="IconChevronRight" size="16"></svg></ng-content>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-slot": "breadcrumb-separator", role: "presentation", "aria-hidden": "true" },
})
export class BreadcrumbSeparator extends StyledPart {
  protected readonly base = breadcrumbSeparatorClassName
  protected readonly IconChevronRight = IconChevronRight
}

/** Stands for the steps left out of a long path. Put it in a menu trigger to list them; the trigger takes the name. */
@Component({
  selector: "span[wwBreadcrumbEllipsis]",
  imports: [Icon],
  template: `<svg [wwIcon]="IconDots" size="16"></svg>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-slot": "breadcrumb-ellipsis", "aria-hidden": "true" },
})
export class BreadcrumbEllipsis extends StyledPart {
  protected readonly base = breadcrumbEllipsisClassName
  protected readonly IconDots = IconDots
}
