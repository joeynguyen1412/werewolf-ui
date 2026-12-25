import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, TemplateRef, computed, contentChild, input, linkedSignal } from "@angular/core"

import type { ClassValue } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

export const markSwapClassName = "grid min-w-0 *:col-start-1 *:row-start-1"
// A hidden spinner pauses instead of stopping, so it holds its angle while it fades.
export const markClassName =
  "flex min-w-0 items-center justify-center transition-opacity duration-fast ease-standard not-data-initial:starting:opacity-0 not-data-current:opacity-0 not-data-current:**:[animation-play-state:paused]"

/**
 * Changes an icon or a line of text in place: every mark shown so far stays mounted in one cell, and only the current one
 * is visible and reachable. A mark that has not shown yet is not rendered. Give the state its words outside it. The
 * template takes the mark's name, so each cell keeps drawing its own:
 * `<span [wwMarkSwap]="status()"><ng-template let-mark>…</ng-template></span>`.
 */
@Component({
  selector: "[wwMarkSwap]",
  imports: [NgTemplateOutlet],
  template: `
    @for (name of shown().names; track name) {
      <span
        data-slot="mark"
        [attr.data-current]="name === wwMarkSwap() || null"
        [attr.data-initial]="name === shown().first || null"
        [attr.aria-hidden]="name === wwMarkSwap() ? null : true"
        [attr.inert]="name === wwMarkSwap() ? null : ''"
        [class]="markClasses()"
      ><ng-container [ngTemplateOutlet]="template()" [ngTemplateOutletContext]="{ $implicit: name }" /></span>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-slot": "mark-swap", "[class]": "classes()" },
})
export class MarkSwap {
  /** Names what shows now. A new name cross-fades to what the template draws for it. */
  readonly wwMarkSwap = input.required<string>()
  readonly class = input<ClassValue>()
  readonly markClass = input<ClassValue>()
  protected readonly template = contentChild.required(TemplateRef)

  protected readonly shown = linkedSignal<string, { first: string; names: readonly string[] }>({
    source: this.wwMarkSwap,
    computation: (mark, previous) => {
      if (!previous) return { first: mark, names: [mark] }
      const { first, names } = previous.value
      return names.includes(mark) ? previous.value : { first, names: [...names, mark] }
    },
  })
  protected readonly classes = computed(() => cn(markSwapClassName, this.class()))
  protected readonly markClasses = computed(() => cn(markClassName, this.markClass()))
}
