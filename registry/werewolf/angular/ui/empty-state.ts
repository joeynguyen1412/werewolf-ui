import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, TemplateRef, computed, contentChild, input } from "@angular/core"

import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

@Component({
  selector: "ww-empty-state",
  imports: [NgTemplateOutlet, Rest],
  template: `
    <section
      data-slot="empty-state"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledby() ?? (ariaLabel() ? null : titleId)"
      [class]="classes()"
      [wwRest]="rest"
    >
      @if (icon(); as icon) {
        <span data-slot="empty-state-icon" aria-hidden="true" class="inline-flex shrink-0 [&_svg]:text-icon-secondary"><ng-container [ngTemplateOutlet]="icon" /></span>
      }
      @let heading = titleTemplate() ?? title();
      <h3 [id]="titleId" data-slot="empty-state-title" class="text-md font-medium text-text-primary">@if (isTemplate(heading)) {<ng-container [ngTemplateOutlet]="heading" />} @else {{{ heading }}}</h3>
      @if (descriptionTemplate() ?? description(); as text) {
        <div data-slot="empty-state-description" class="max-w-sm text-sm text-text-secondary">@if (isTemplate(text)) {<ng-container [ngTemplateOutlet]="text" />} @else {{{ text }}}</div>
      }
      @if (action(); as action) {
        <div data-slot="empty-state-actions" class="flex flex-wrap items-center justify-center gap-sm"><ng-container [ngTemplateOutlet]="action" /></div>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyState extends Part {
  /** The heading. An <ng-template #title> takes richer content. */
  readonly title = input<Content>()
  /** A sentence under the title. An <ng-template #description> takes richer content. */
  readonly description = input<Content>()
  readonly ariaLabel = input<string | null>(null, { alias: "aria-label" })
  readonly ariaLabelledby = input<string | null>(null, { alias: "aria-labelledby" })
  /** The heading. An <ng-template #title> takes richer content. */
  readonly titleTemplate = contentChild("title", { read: TemplateRef, descendants: false })
  /** A sentence under the title. An <ng-template #description> takes richer content. */
  readonly descriptionTemplate = contentChild("description", { read: TemplateRef, descendants: false })
  /** A decorative Tabler icon over the title, hidden from screen readers. */
  readonly icon = contentChild("icon", { read: TemplateRef, descendants: false })
  /** Actions under the description, such as a Button. */
  readonly action = contentChild("action", { read: TemplateRef, descendants: false })

  protected readonly titleId = useId("empty-state-title")
  protected readonly isTemplate = isTemplate
  protected readonly classes = computed(() => cn("flex flex-col items-center gap-lg p-2xl text-center font-sans", this.class()))
}
