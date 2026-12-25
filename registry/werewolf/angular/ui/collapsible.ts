import { ChangeDetectionStrategy, Component, Directive, ElementRef, booleanAttribute, computed, inject, input, model, viewChild } from "@angular/core"

import { pressElement, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Part, Rest, StyledPart } from "@/registry/werewolf/angular/lib/part"
import { useInitial, usePresence } from "@/registry/werewolf/angular/lib/presence"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/collapsible.spec.json. Single disclosure section without Accordion's heading wrapper.
export const collapsibleClassName = "flex w-full flex-col"

export const collapsibleTriggerClassName = [
  "relative inline-flex w-fit items-center gap-xs rounded-element px-sm py-xs min-h-(--size-element-sm) text-start",
  "font-sans text-sm font-medium text-text-primary",
  // Transparent ::before keeps compact triggers at least size-target-min (44px on touch) without inflating visual height.
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  // transition-control fades overlays and scale without fading the focus ring.
  "transition-control duration-fast ease-standard",
  "motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "disabled:pointer-events-none disabled:text-text-disabled",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary disabled:[&_svg]:text-icon-disabled",
].join(" ")

// Height animates to and from auto where interpolate-size is supported; elsewhere it opens in one step and fades on exit.
export const collapsibleContentClassName = [
  "overflow-hidden font-sans text-sm text-text-secondary",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")

// Padding sits inside the animated container so nothing peeks out while height starts or ends at zero.
export const collapsibleBodyClassName = "py-sm"

export type CollapsibleContext = { readonly open: boolean; readonly disabled: boolean; readonly contentId: string; toggle(): void }

/** `<div wwCollapsible [(open)]="open"><button wwCollapsibleTrigger>Details</button><ww-collapsible-content>…</ww-collapsible-content></div>` */
@Directive({
  selector: "[wwCollapsible]",
  host: { "data-slot": "collapsible", "[attr.data-state]": "open() ? 'open' : 'closed'", "[attr.data-disabled]": "disabled() ? '' : null" },
})
export class Collapsible extends StyledPart {
  /** Whether the section is open: bind it with [(open)]. */
  readonly open = model(false)
  /** Prevents opening or closing the section. */
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly contentId = useId("collapsible-content")
  protected readonly base = collapsibleClassName

  toggle() {
    if (!this.disabled()) this.open.update((open) => !open)
  }
}

@Directive({
  selector: "button[wwCollapsibleTrigger]",
  host: {
    "data-slot": "collapsible-trigger",
    type: "button",
    "[attr.data-state]": "root.open() ? 'open' : 'closed'",
    "[attr.aria-expanded]": "root.open()",
    "[attr.aria-controls]": "root.contentId",
    "[disabled]": "off()",
    "[attr.data-disabled]": "off() ? '' : null",
    "(click)": "press($event)",
  },
})
export class CollapsibleTrigger extends StyledPart {
  /** Prevents opening or closing the section. */
  readonly disabled = input(false, { transform: booleanAttribute })
  protected readonly root = inject(Collapsible)
  protected readonly off = computed(() => this.disabled() || this.root.disabled())
  protected readonly base = collapsibleTriggerClassName

  constructor() {
    super()
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
    const press = () => pressElement(element)
    useAgentControl(() => ({
      kind: "collapsible",
      element: () => element,
      state: () => ({ open: this.root.open() }),
      actions: {
        expand: () => {
          if (!this.root.open()) press()
        },
        collapse: () => {
          if (this.root.open()) press()
        },
        toggle: press,
      },
    }))
  }

  protected press(event: Event) {
    if (!event.defaultPrevented) this.root.toggle()
  }
}

/** Leaves the page once its closing animation ends, unless forceMount keeps it, hidden. */
@Component({
  selector: "ww-collapsible-content",
  imports: [Rest],
  template: `
    @if (present() || forceMount()) {
      <div
        #element
        [id]="id() ?? root.contentId"
        data-slot="collapsible-content"
        [attr.data-state]="root.open() ? 'open' : 'closed'"
        [attr.data-initial]="initial() || null"
        [attr.data-disabled]="root.disabled() ? '' : null"
        [hidden]="!present()"
        [class]="contentClasses"
        [wwRest]="rest"
      >
        <div data-slot="collapsible-body" [class]="classes()"><ng-content /></div>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CollapsibleContent extends Part {
  readonly id = input<string>()
  /** Keeps the content on the page, hidden, while the section is closed. */
  readonly forceMount = input(false, { transform: booleanAttribute })

  protected readonly root = inject(Collapsible)
  private readonly element = viewChild<ElementRef<HTMLElement>>("element")
  protected readonly initial = useInitial(this.root.open)
  protected readonly present = usePresence(this.root.open, () => this.element()?.nativeElement)
  protected readonly contentClasses = collapsibleContentClassName
  protected readonly classes = computed(() => cn(collapsibleBodyClassName, this.class()))
}
