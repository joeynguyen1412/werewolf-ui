import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, TemplateRef, booleanAttribute, computed, contentChild, input, model } from "@angular/core"
import IconExternalLink from "@tabler/icons-angular/icons/IconExternalLink"

import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { Popover, PopoverContent, PopoverTrigger, Portal } from "@/registry/werewolf/angular/ui/popover"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/citation.spec.json. Inline source pill with a 44px touch hit-area extension that
// opens a keyboard- and touch-accessible preview card.
export const citationTriggerClassName = cn(
  "relative inline-flex h-inline-sm shrink-0 items-center justify-center gap-2xs rounded-full px-xs align-middle",
  "bg-background-gray font-mono text-xs font-medium text-text-secondary whitespace-nowrap select-none cursor-pointer",
  // Hit area: a transparent ::before ensures size-target-min (44px on touch) around the 20px inline pill.
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed outline-hidden focus-visible:focus-ring"
)

export const citationContentClassName = "flex flex-col gap-xs"

export const citationDomainClassName = "flex items-center justify-between gap-sm text-xs text-text-tertiary [&_svg]:shrink-0"

export const citationLinkClassName =
  "inline-block rounded-inner font-sans text-sm font-medium text-text-primary underline underline-offset-4 outline-hidden transition-[color] duration-fast ease-standard hover:text-text-accent focus-visible:focus-ring"

export const citationSnippetClassName = "text-xs text-text-secondary"

export function deriveDomain(href: string): string {
  const trimmed = href.trim()
  if (!trimmed) return ""
  try {
    const parsed = new URL(trimmed)
    if (parsed.hostname) return parsed.hostname.replace(/^www\./i, "")
  } catch {
    // Relative or partial URLs cannot construct URL without a base; fall back to host-like parsing.
  }
  if (trimmed.startsWith("/")) return trimmed
  return trimmed.replace(/^https?:\/\/(?:www\.)?/i, "").split(/[/?#]/)[0] || trimmed
}

export function safeHref(href: string): string {
  const trimmed = href.trim()
  // Security: block executable URI schemes in rendered external links.
  if (/^(?:javascript|vbscript|data):/i.test(trimmed)) return "#"
  return trimmed || "#"
}

/** An inline source pill that opens a preview of the source: `<ww-citation index="1" title="Design tokens" href="https://example.com/tokens" />`. */
@Component({
  selector: "ww-citation",
  imports: [Icon, NgTemplateOutlet, Popover, PopoverContent, PopoverTrigger, Portal, Rest],
  template: `
    @let quote = snippetTemplate() ?? snippet();
    <ng-container wwPopover [(open)]="open">
      <button
        wwPopoverTrigger
        type="button"
        data-slot="citation"
        [attr.data-show-domain]="showDomain() || null"
        [attr.aria-label]="ariaLabel() ?? (host() ? title() + ' (' + host() + ')' : title())"
        [class]="classes()"
        [wwRest]="rest"
      >
        @if (hasIndex()) {<span data-slot="citation-index">[{{ index() }}]</span>}
        @if ((showDomain() || !hasIndex()) && host()) {<span data-slot="citation-pill-domain">{{ host() }}</span>}
      </button>
      <!-- The panel is named by the source's title, not by the pill. -->
      <ww-popover-content *wwPortal [aria-labelledby]="titleId" [class]="contentClasses">
        <div data-slot="citation-domain" [class]="domainClasses"><span class="truncate">{{ host() }}</span><svg [wwIcon]="IconExternalLink" size="16" aria-hidden="true"></svg></div>
        <a [id]="titleId" data-slot="citation-title" [href]="link()" target="_blank" rel="noopener noreferrer" [class]="linkClasses">{{ title() }}</a>
        @if (quote) {<div data-slot="citation-snippet" [class]="snippetClasses">@if (isTemplate(quote)) {<ng-container [ngTemplateOutlet]="quote" />} @else {{{ quote }}}</div>}
      </ww-popover-content>
    </ng-container>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Citation extends Part {
  /** Optional reference number or label shown inside the inline pill, such as 1. */
  readonly index = input<number | string>()
  /** Source title shown as an external link in the preview card and in the trigger aria-label. */
  readonly title = input.required<string>()
  /** Source URL linked from the preview card and used to derive domain when omitted. */
  readonly href = input.required<string>()
  /** Short host label. Derived safely from href when omitted. */
  readonly domain = input<string>()
  /** Optional quoted excerpt shown in the preview popover. An <ng-template #snippet> takes richer content. */
  readonly snippet = input<Content>()
  /** Shows the domain beside the index inside the inline pill. Default false. */
  readonly showDomain = input(false, { transform: booleanAttribute })
  /** The card is open: bind it with [(open)]. */
  readonly open = model(false)
  readonly ariaLabel = input<string | null>(null, { alias: "aria-label" })
  /** Optional quoted excerpt shown in the preview popover. An <ng-template #snippet> takes richer content. */
  readonly snippetTemplate = contentChild("snippet", { read: TemplateRef, descendants: false })

  protected readonly titleId = useId("citation-title")
  protected readonly host = computed(() => this.domain() ?? deriveDomain(this.href()))
  protected readonly link = computed(() => safeHref(this.href()))
  protected readonly hasIndex = computed(() => (this.index() ?? "") !== "")
  protected readonly classes = computed(() => cn(citationTriggerClassName, this.class()))
  protected readonly contentClasses = citationContentClassName
  protected readonly domainClasses = citationDomainClassName
  protected readonly linkClasses = citationLinkClassName
  protected readonly snippetClasses = citationSnippetClassName
  protected readonly isTemplate = isTemplate
  protected readonly IconExternalLink = IconExternalLink
}
