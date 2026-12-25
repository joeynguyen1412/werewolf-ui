import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, booleanAttribute, computed, input, linkedSignal, output, viewChild } from "@angular/core"

import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { useInitial, usePresence } from "@/registry/werewolf/angular/lib/presence"
import { cn } from "@/registry/werewolf/lib/utils"

// It clips only while it moves: once settled, a focus ring or a shadow inside shows in full.
export const revealClassName = [
  "min-w-0 overflow-hidden data-settled:overflow-visible",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")

/** Puts each item that just left the list back after the one it followed, so its Reveal can close in place. */
export function withLeaving<T>(shown: readonly T[], items: readonly T[], keyOf: (item: T) => string): T[] {
  const live = new Set(items.map(keyOf))
  const result = [...items]
  shown.forEach((item, index) => {
    if (live.has(keyOf(item))) return
    const previous = index > 0 ? keyOf(shown[index - 1]) : undefined
    result.splice(result.findIndex((other) => keyOf(other) === previous) + 1, 0, item)
  })
  return result
}

/**
 * A block that opens its own space and gives it back, so what sits below moves with it: `<ww-reveal [open]="open()">`. In
 * a parent with a gap, take the gap back with a negative margin and pad the content instead (`-mt-sm *:pt-sm`), so
 * nothing jumps when it mounts or leaves. Closing, it keeps drawing its content, out of reach: keep it as it was until
 * `(closed)` if it would change.
 */
@Component({
  selector: "ww-reveal",
  imports: [NgTemplateOutlet, Rest],
  template: `
    <ng-template #content><div><ng-content /></div></ng-template>
    @if (present()) {
      @if (tag() === "li") {
        <li
          #element
          data-slot="reveal"
          [attr.data-state]="open() ? 'open' : 'closed'"
          [attr.data-initial]="initial() || null"
          [attr.data-settled]="initial() || (open() && settled()) || null"
          [attr.aria-hidden]="open() ? null : true"
          [attr.inert]="open() ? null : ''"
          [class]="classes()"
          [wwRest]="rest"
          (transitionend)="ended($event)"
        ><ng-container [ngTemplateOutlet]="content" /></li>
      } @else {
        <div
          #element
          data-slot="reveal"
          [attr.data-state]="open() ? 'open' : 'closed'"
          [attr.data-initial]="initial() || null"
          [attr.data-settled]="initial() || (open() && settled()) || null"
          [attr.aria-hidden]="open() ? null : true"
          [attr.inert]="open() ? null : ''"
          [class]="classes()"
          [wwRest]="rest"
          (transitionend)="ended($event)"
        ><ng-container [ngTemplateOutlet]="content" /></div>
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Reveal extends Part {
  readonly open = input.required({ transform: booleanAttribute })
  /** The part itself mounts to arrive, as a new row does. Without it, what is open at the first render shows at once. */
  readonly arrives = input(false, { transform: booleanAttribute })
  readonly tag = input<"div" | "li">("div", { alias: "as" })
  readonly closed = output<void>()

  private readonly element = viewChild<ElementRef<HTMLElement>>("element")
  private readonly wasOpen = useInitial(this.open)
  protected readonly present = usePresence(this.open, () => this.element()?.nativeElement)
  protected readonly initial = computed(() => this.wasOpen() && !this.arrives())
  protected readonly settled = linkedSignal({ source: this.open, computation: () => false })
  protected readonly classes = computed(() => cn(revealClassName, this.class()))

  constructor() {
    super()
    let was = false
    afterRenderEffect(() => {
      const present = this.present()
      if (was && !present && !this.open()) this.closed.emit()
      was = present
    })
  }

  protected ended(event: TransitionEvent) {
    if (this.open() && event.target === event.currentTarget) this.settled.set(true)
  }
}
