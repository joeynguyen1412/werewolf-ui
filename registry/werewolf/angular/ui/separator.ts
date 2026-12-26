import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, TemplateRef, booleanAttribute, computed, contentChild, input } from "@angular/core"
import { cva } from "class-variance-authority"

import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/separator.spec.json. A 1px line in the divider color: the top border when
// horizontal, the start border when vertical, so it follows the reading direction.
const separatorCva = cva("shrink-0 border-border", {
  variants: {
    orientation: {
      horizontal: "w-full border-t",
      // Stretches to the height of a flex row, whatever the row aligns its items to.
      vertical: "self-stretch border-s",
    },
  },
  defaultVariants: {
    orientation: "horizontal",
  },
})

export const separatorVariants = (...args: Parameters<typeof separatorCva>) => cn(separatorCva(...args))

// With a label: a row with a line on each side of a short secondary text, such as "or" between two ways to sign in.
export const separatorWrapperClassName = "flex w-full items-center gap-md"

export const separatorLineClassName = "flex-1 border-t border-border"

export const separatorLabelClassName = "shrink-0 whitespace-nowrap font-sans text-sm text-text-secondary"

/**
 * A decorative line has no role. A semantic one is a separator; horizontal is its implicit orientation, so only a vertical
 * one says which way it runs.
 */
@Component({
  selector: "ww-separator",
  imports: [NgTemplateOutlet, Rest],
  template: `
    <div
      data-slot="separator"
      [attr.data-orientation]="orientation()"
      [attr.role]="decorative() ? 'none' : 'separator'"
      [attr.aria-orientation]="!decorative() && orientation() === 'vertical' ? 'vertical' : null"
      [class]="classes()"
      [wwRest]="rest"
    >
      @if (text(); as text) {
        <span data-slot="separator-line" [class]="lineClasses"></span>
        <span data-slot="separator-label" [class]="labelClasses">@if (isTemplate(text)) {<ng-container [ngTemplateOutlet]="text" />} @else {{{ text }}}</span>
        <span data-slot="separator-line" [class]="lineClasses"></span>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Separator extends Part {
  readonly orientation = input<"horizontal" | "vertical">("horizontal")
  /** Hides the line from screen readers. Set false only when it splits two groups a reader should hear as separate. */
  readonly decorative = input(true, { transform: booleanAttribute })
  /** A word or two in the middle of a horizontal line: "or". An <ng-template #label> takes richer content. */
  readonly label = input<Content>()
  /** A word or two in the middle of a horizontal line: "or". An <ng-template #label> takes richer content. */
  readonly labelTemplate = contentChild("label", { read: TemplateRef, descendants: false })

  protected readonly text = computed(() => (this.orientation() === "horizontal" ? (this.labelTemplate() ?? this.label()) : null))
  protected readonly classes = computed(() => (this.text() ? cn(separatorWrapperClassName, this.class()) : cn(separatorVariants({ orientation: this.orientation() }), this.class())))
  protected readonly lineClasses = separatorLineClassName
  protected readonly labelClasses = separatorLabelClassName
  protected readonly isTemplate = isTemplate
}
