import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core"
import IconExternalLink from "@tabler/icons-angular/icons/IconExternalLink"

import { Icon } from "@/registry/werewolf/angular/lib/icon"
import type { ClassValue } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

export type LinkVariant = "default" | "subtle"

export const linkClassName = [
  "inline-flex items-center gap-xs rounded-inner font-sans underline underline-offset-4",
  "transition-[color] duration-fast ease-standard outline-hidden focus-visible:focus-ring hover:text-text-primary",
  "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-icon-md",
].join(" ")

// The icon follows the link: accent next to accent text, secondary next to subtle text.
export const linkColors: Record<LinkVariant, string> = {
  default: "text-text-accent [&_svg]:text-icon-accent",
  subtle: "text-text-secondary [&_svg]:text-icon-secondary",
}

/** rel with noopener and noreferrer added whenever the link opens a new browsing context. */
export function safeRel(target: string | undefined, ...values: (string | undefined)[]): string | undefined {
  const relationships = new Set(values.flatMap((value) => value?.split(/\s+/).filter(Boolean) ?? []))
  if (target?.toLowerCase() === "_blank") {
    relationships.add("noopener")
    relationships.add("noreferrer")
  }
  return relationships.size ? [...relationships].join(" ") : undefined
}

/** `<a wwLink href="/docs">Docs</a>`, and with the router `<a wwLink routerLink="/docs">Docs</a>`. */
@Component({
  selector: "a[wwLink]",
  imports: [Icon],
  template: `<ng-content />@if (external()) {<svg [wwIcon]="IconExternalLink" size="16" aria-hidden="true"></svg>}`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "data-slot": "link",
    "[attr.data-variant]": "variant()",
    "[attr.data-external]": "external() || null",
    "[attr.target]": "target()",
    "[attr.rel]": "safeRel(target(), rel())",
    "[class]": "classes()",
  },
})
export class Link {
  readonly class = input<ClassValue>()
  readonly variant = input<LinkVariant>("default")
  /** Adds the external-link icon after the text. */
  readonly external = input(false, { transform: booleanAttribute })
  readonly target = input<string>()
  readonly rel = input<string>()

  protected readonly IconExternalLink = IconExternalLink
  protected readonly safeRel = safeRel
  protected readonly classes = computed(() => cn(linkClassName, linkColors[this.variant()], this.class()))
}
