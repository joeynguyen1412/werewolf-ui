import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, Directive, ElementRef, booleanAttribute, computed, inject, input, model, numberAttribute, viewChild } from "@angular/core"
import IconChevronDown from "@tabler/icons-angular/icons/IconChevronDown"

import { accordionControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Part, Rest, StyledPart } from "@/registry/werewolf/angular/lib/part"
import { usePresence } from "@/registry/werewolf/angular/lib/presence"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/accordion.spec.json. Sections that open in place: a row per section with its title
// and a caret that turns, a divider under each section.
export const accordionClassName = "flex w-full flex-col"

export const accordionItemClassName = "border-b border-border"

export const accordionTriggerClassName = [
  "flex min-h-(--size-element-md) flex-1 items-center justify-between gap-sm py-md text-start",
  "rounded-inner font-sans text-sm font-medium text-text-primary",
  "outline-hidden hover:underline focus-visible:focus-ring",
  "disabled:pointer-events-none disabled:text-text-disabled",
  // The caret: 16px, secondary, half a turn when open, only when the user allows motion.
  "[&_svg]:shrink-0 [&_svg]:text-icon-secondary disabled:[&_svg]:text-icon-disabled",
  "[&_svg]:transition-none [&_svg]:motion-safe:transition-transform [&_svg]:duration-medium [&_svg]:ease-standard data-[state=open]:[&_svg]:rotate-180",
].join(" ")

// Opens by growing from no height to its own, and fading in, only when the user allows motion; without it, it only
// fades. It closes the same way in reverse (ease-exit). The height needs a browser that can animate to and from auto;
// elsewhere it opens in one step, and on close it fades, then folds in one step.
export const accordionContentClassName = [
  "overflow-hidden font-sans text-sm text-text-secondary",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "starting:opacity-0 motion-safe:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")

// The padding sits inside the part that grows, so nothing shows while it starts from no height.
export const accordionBodyClassName = "pb-md"

export type HeadingLevel = 2 | 3 | 4

export type AccordionValue<T extends "single" | "multiple"> = T extends "single" ? string : string[]

/**
 * `<div wwAccordion><div wwAccordionItem value="a"><ww-accordion-trigger>…</ww-accordion-trigger><ww-accordion-content>…</ww-accordion-content></div></div>`.
 * With type="multiple" any number of sections open, and the value is a list.
 */
@Directive({
  selector: "[wwAccordion]",
  host: { "data-slot": "accordion", "[attr.data-orientation]": "orientation()", "[attr.dir]": "dir()", "(keydown)": "keydown($event)" },
})
export class Accordion<T extends "single" | "multiple" = "single"> extends StyledPart {
  /** single opens one section at a time and can close it again by default (collapsible); multiple opens any. */
  readonly type = input<T>("single" as T)
  /** The open section (single) or sections (multiple): bind it with [(value)]. */
  readonly value = model<AccordionValue<T> | undefined>()
  /** single only: whether the open section closes on a second press. */
  readonly collapsible = input(true, { transform: booleanAttribute })
  readonly disabled = input(false, { transform: booleanAttribute })
  /** The level of the heading that holds each trigger: 3 under a page's h2 sections. */
  readonly headingLevel = input(3, { transform: numberAttribute })
  readonly dir = input<"ltr" | "rtl">()
  readonly orientation = input<"vertical" | "horizontal">("vertical")

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  private readonly open = computed(() => [this.value() ?? []].flat() as string[])
  protected readonly base = accordionClassName

  constructor() {
    super()
    useAgentControl(() => accordionControl(() => this.element, { type: this.type() }))
  }

  isOpen(section: string) {
    return this.open().includes(section)
  }

  toggle(section: string) {
    const open = this.open()
    const isOpen = open.includes(section)
    let next: string | string[]
    if (this.type() === "multiple") next = isOpen ? open.filter((other) => other !== section) : [...open, section]
    else if (isOpen) {
      // A single accordion that is not collapsible keeps its open section on a second press.
      if (!this.collapsible()) return
      next = ""
    } else next = section
    this.value.set(next as AccordionValue<T>)
  }

  // The arrow keys move between the triggers of this accordion, Home and End go to the first and the last; disabled
  // triggers are skipped, and the ends wrap round.
  protected keydown(event: KeyboardEvent) {
    const target = event.target as HTMLElement
    if (event.defaultPrevented || target.dataset["slot"] !== "accordion-trigger") return
    const root = this.element
    const triggers = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-slot="accordion-trigger"]')).filter((trigger) => !trigger.disabled && trigger.closest('[data-slot="accordion"]') === root)
    const index = triggers.indexOf(target as HTMLButtonElement)
    if (index < 0) return
    const vertical = this.orientation() === "vertical"
    const rtl = (this.dir() ?? getComputedStyle(root).direction) === "rtl"
    const back = vertical ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft"
    const forward = vertical ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight"
    const moves: Record<string, number> = { [forward]: (index + 1) % triggers.length, [back]: (index - 1 + triggers.length) % triggers.length, Home: 0, End: triggers.length - 1 }
    const next = moves[event.key]
    if (next === undefined) return
    event.preventDefault()
    triggers[next].focus()
  }
}

@Directive({
  selector: "[wwAccordionItem]",
  host: {
    "data-slot": "accordion-item",
    "[attr.data-state]": "state()",
    "[attr.data-disabled]": "off() ? '' : null",
    "[attr.data-orientation]": "root.orientation()",
    "[attr.data-value]": "value()",
  },
})
export class AccordionItem extends StyledPart {
  /** The open section (single) or sections (multiple): bind it with [(value)]. */
  readonly value = input.required<string>()
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly root = inject<Accordion<"single" | "multiple">>(Accordion)
  readonly open = computed(() => this.root.isOpen(this.value()))
  readonly state = computed(() => (this.open() ? "open" : "closed"))
  readonly off = computed(() => this.root.disabled() || this.disabled())
  readonly triggerId = useId("accordion-trigger")
  readonly contentId = useId("accordion-content")
  protected readonly base = accordionItemClassName
}

/** The heading of a section with the button in it. The heading level comes from the Accordion's headingLevel. */
@Component({
  selector: "ww-accordion-trigger",
  imports: [Icon, NgTemplateOutlet, Rest],
  template: `
    <ng-template #button>
      <button
        data-slot="accordion-trigger"
        type="button"
        [id]="item.triggerId"
        [attr.aria-controls]="item.open() ? item.contentId : null"
        [attr.aria-expanded]="item.open()"
        [attr.data-state]="item.state()"
        [attr.data-disabled]="item.off() ? '' : null"
        [disabled]="item.off()"
        [attr.data-orientation]="root.orientation()"
        [class]="classes()"
        [wwRest]="rest"
        (click)="press($event)"
      >
        <ng-content />
        <svg [wwIcon]="IconChevronDown" size="16" aria-hidden="true"></svg>
      </button>
    </ng-template>
    @switch (root.headingLevel()) {
      @case (2) {<h2 data-slot="accordion-heading" [attr.data-orientation]="root.orientation()" [attr.data-state]="item.state()" [attr.data-disabled]="item.off() ? '' : null" class="flex"><ng-container [ngTemplateOutlet]="button" /></h2>}
      @case (4) {<h4 data-slot="accordion-heading" [attr.data-orientation]="root.orientation()" [attr.data-state]="item.state()" [attr.data-disabled]="item.off() ? '' : null" class="flex"><ng-container [ngTemplateOutlet]="button" /></h4>}
      @default {<h3 data-slot="accordion-heading" [attr.data-orientation]="root.orientation()" [attr.data-state]="item.state()" [attr.data-disabled]="item.off() ? '' : null" class="flex"><ng-container [ngTemplateOutlet]="button" /></h3>}
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccordionTrigger extends Part {
  protected readonly item = inject(AccordionItem)
  protected readonly root = this.item.root
  protected readonly classes = computed(() => cn(accordionTriggerClassName, this.class()))
  protected readonly IconChevronDown = IconChevronDown

  protected press(event: Event) {
    if (!event.defaultPrevented) this.root.toggle(this.item.value())
  }
}

/** A closed section keeps its region, hidden and empty, once its closing animation ends. */
@Component({
  selector: "ww-accordion-content",
  imports: [Rest],
  template: `
    <div
      #element
      data-slot="accordion-content"
      role="region"
      [id]="id() ?? item.contentId"
      [attr.aria-labelledby]="item.triggerId"
      [attr.data-state]="item.state()"
      [attr.data-disabled]="item.off() ? '' : null"
      [attr.data-orientation]="item.root.orientation()"
      [hidden]="!present()"
      [class]="contentClasses"
      [wwRest]="rest"
    >@if (present()) {<div [class]="classes()"><ng-content /></div>}</div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccordionContent extends Part {
  readonly id = input<string>()
  protected readonly item = inject(AccordionItem)
  private readonly element = viewChild<ElementRef<HTMLElement>>("element")
  protected readonly present = usePresence(this.item.open, () => this.element()?.nativeElement)
  protected readonly contentClasses = accordionContentClassName
  protected readonly classes = computed(() => cn(accordionBodyClassName, this.class()))
}
