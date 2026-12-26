import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, TemplateRef, afterNextRender, booleanAttribute, computed, contentChild, inject, input, model, viewChild, type OnInit } from "@angular/core"
import { cva, type VariantProps } from "class-variance-authority"

import { choiceControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { Collection } from "@/registry/werewolf/angular/lib/collection"
import type { Content } from "@/registry/werewolf/angular/lib/content"
import { FormPart, useFormReset } from "@/registry/werewolf/angular/lib/form"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { useInitial, usePresence } from "@/registry/werewolf/angular/lib/presence"
import { rovingKeydown } from "@/registry/werewolf/angular/lib/roving-focus"
import { LabelRow } from "@/registry/werewolf/angular/ui/label"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/radio-group.spec.json. One choice out of a few, each a 16px circle. The group is
// one tab stop and arrow keys move the choice.
export const radioGroupCva = cva("min-w-0", {
  variants: {
    orientation: {
      // Options with a description need more room between them than label to description (gap-xs).
      vertical: "flex flex-col gap-md",
      horizontal: "flex flex-row flex-wrap gap-x-lg gap-y-md",
    },
    variant: {
      default: "",
      // Grouped sculpted obsidian/ceramic container: unselected rows stay open with no border; only the checked row fills with surface-picked.
      card: "gap-2xs rounded-shell border border-transparent bg-background-surface [--ring-offset-color:var(--color-background-surface)] p-sm shadow-panel",
    },
  },
  defaultVariants: {
    orientation: "vertical",
    variant: "default",
  },
})

export const radioGroupVariants = (...args: Parameters<typeof radioGroupCva>) => cn(radioGroupCva(...args))

// A hollow ring (border-control, 3:1 on every background) with a lit dot when picked. Disabled rings and dots take the
// disabled pair, the dot through currentColor.
export const radioGroupItemClassName = [
  "relative inline-flex size-6 shrink-0 items-center justify-center",
  "rounded-full border border-border-control bg-transparent",
  // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch).
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring",
  "hover:overlay-hover active:overlay-pressed",
  "aria-invalid:border-border-danger aria-checked:border-border-control",
  "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:shadow-none disabled:text-icon-disabled",
  "aria-checked:disabled:bg-background-disabled",
].join(" ")

// The dot scales in on the tactile curve and fades out when another item takes over.
export const radioGroupIndicatorClassName = [
  "block size-2.5 rounded-full bg-accent-hot glow-accent",
  "transition-[opacity,scale] duration-tactile ease-tactile not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:scale-50",
  "data-[state=unchecked]:animate-exit-fade",
  "data-disabled:bg-current data-disabled:shadow-none",
].join(" ")

// Unselected rows sit borderless and flush inside the grouped RadioGroup panel; only the picked row fills, with surface-picked.
export const radioGroupCardClassName = [
  "relative min-w-0 rounded-[calc(var(--radius-shell)-var(--spacing-sm)-var(--border-width))] border border-transparent bg-transparent p-md",
  "transition-control duration-fast ease-standard hover:overlay-hover",
  "[&_label]:cursor-pointer [&_label]:after:absolute [&_label]:after:inset-0",
  "has-aria-checked:surface-picked",
  "has-disabled:pointer-events-none",
  "in-data-[orientation=horizontal]:flex-1",
].join(" ")

export type RadioGroupVariant = NonNullable<VariantProps<typeof radioGroupCva>["variant"]>

/** `<ww-radio-group [(value)]="plan" aria-label="Plan"><ww-radio-group-item value="pro" label="Pro" />…</ww-radio-group>` */
@Component({
  selector: "ww-radio-group",
  imports: [Rest],
  template: `
    <div
      #group
      data-slot="radio-group"
      role="radiogroup"
      data-roving-group=""
      [attr.id]="id()"
      [attr.aria-required]="required()"
      [attr.aria-orientation]="orientation()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledby()"
      [attr.aria-describedby]="ariaDescribedby()"
      [attr.aria-invalid]="showInvalid()"
      [attr.dir]="dir()"
      [attr.data-variant]="variant()"
      [attr.data-orientation]="orientation()"
      [attr.data-disabled]="disabled() ? '' : null"
      [class]="classes()"
      [wwRest]="rest"
      (keydown)="keydown($event)"
      (focusout)="left($event)"
    ><ng-content /></div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RadioGroup extends FormPart {
  /** The picked value: bind it with [(value)]. */
  readonly value = model<string | undefined>()
  readonly orientation = input<NonNullable<VariantProps<typeof radioGroupCva>["orientation"]>>("vertical")
  readonly variant = input<RadioGroupVariant>("default")
  readonly loop = input(true, { transform: booleanAttribute })
  readonly dir = input<"ltr" | "rtl">("ltr")

  readonly collection = new Collection<RadioGroupItem>()
  /** One option takes the Tab key: the picked one, or the first that is not disabled while none is. */
  readonly tabStop = computed(() => {
    const enabled = this.collection.items().filter((item) => !item.off())
    return enabled.find((item) => item.checked()) ?? enabled[0]
  })
  private readonly group = viewChild.required<ElementRef<HTMLElement>>("group")
  private readonly injector = inject(Injector)
  protected readonly classes = computed(() => cn(radioGroupVariants({ orientation: this.orientation(), variant: this.variant() }), this.class()))

  constructor() {
    super()
    const element = () => this.group().nativeElement
    useAgentControl(() =>
      choiceControl(element, {
        kind: "radiogroup",
        option: '[role="radio"]',
        selected: (radio) => radio.getAttribute("aria-checked") === "true",
        valueOf: (radio) => (radio as HTMLButtonElement).value,
      }),
    )
    useFormReset(
      element,
      this.value,
      (initial) => this.value.set(initial),
      (initial) => {
        for (const { native, value } of this.collection.items()) if (native) native.defaultChecked = value() === initial
      },
    )
  }

  pick(value: string) {
    if (value === this.value()) return
    this.value.set(value)
    // A form that listens for input or change hears a pick, as it would from a native control.
    afterNextRender(
      () => {
        const radio = this.collection.items().find((item) => item.value() === value)?.native
        for (const type of ["input", "change"]) radio?.dispatchEvent(new Event(type, { bubbles: true }))
      },
      { injector: this.injector },
    )
  }

  // The arrow keys move between the options and pick the one they land on, as native radios do.
  protected keydown(event: KeyboardEvent) {
    const radio = rovingKeydown(event, this.group().nativeElement, { items: "[role=radio]", orientation: "both", loop: this.loop(), dir: this.dir() })
    if (radio) this.pick((radio as HTMLButtonElement).value)
  }

  protected left(event: FocusEvent) {
    if (!this.group().nativeElement.contains(event.relatedTarget as Node | null)) this.leave()
  }
}

@Component({
  selector: "ww-radio-group-item",
  imports: [LabelRow, NgTemplateOutlet, Rest],
  template: `
    <ng-template #radio>
      <button
        #button
        data-slot="radio-group-item"
        type="button"
        role="radio"
        [attr.id]="controlId()"
        [value]="value()"
        [attr.aria-checked]="checked()"
        [attr.aria-describedby]="describedBy()"
        [attr.data-state]="checked() ? 'checked' : 'unchecked'"
        [attr.data-disabled]="off() ? '' : null"
        [disabled]="off()"
        [attr.tabindex]="(checked() && !off()) || root.tabStop() === this ? 0 : -1"
        [attr.data-orientation]="root.orientation()"
        [class]="buttonClasses()"
        [wwRest]="rest"
        (click)="press($event)"
        (keydown.enter)="$event.preventDefault()"
      >
        @if (present()) {
          <span #dot [attr.data-state]="checked() ? 'checked' : 'unchecked'" [attr.data-disabled]="off() ? '' : null" data-slot="radio-group-indicator" [attr.data-initial]="initial() || null" [class]="indicatorClasses"></span>
        }
      </button>
      <!-- Takes part in a form like a native radio: the button is what people press. -->
      <input
        #native
        type="radio"
        aria-hidden="true"
        tabindex="-1"
        style="position: absolute; pointer-events: none; opacity: 0; margin: 0; transform: translateX(-100%)"
        [attr.name]="root.name()"
        [value]="value()"
        [checked]="checked()"
        [required]="root.required()"
        [disabled]="off()"
      />
    </ng-template>
    @if (text(); as text) {
      <ww-label-row [for]="controlId()!" [label]="text" [description]="detail()" [descriptionId]="descriptionId" [disabled]="off()" [class]="rowClasses()"><ng-container [ngTemplateOutlet]="radio" /></ww-label-row>
    } @else {
      <ng-container [ngTemplateOutlet]="radio" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RadioGroupItem extends Part implements OnInit {
  /** What the group holds once this option is picked. */
  readonly value = input.required<string>()
  /** The visible name, after the circle. A press on it picks this option. An <ng-template #label> takes richer content. */
  readonly label = input<Content>()
  /** A second line under the label, linked to the option with aria-describedby. Only with a label. */
  readonly description = input<Content>()
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly id = input<string>()
  readonly ariaDescribedby = input<string | null>(null, { alias: "aria-describedby" })
  /** The visible name, after the circle. A press on it picks this option. An <ng-template #label> takes richer content. */
  readonly labelTemplate = contentChild("label", { read: TemplateRef, descendants: false })
  /** A second line under the label, linked to the option with aria-describedby. Only with a label. */
  readonly descriptionTemplate = contentChild("description", { read: TemplateRef, descendants: false })

  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  protected readonly root = inject(RadioGroup)
  private readonly destroyRef = inject(DestroyRef)
  private readonly nativeRef = viewChild<ElementRef<HTMLInputElement>>("native")
  private readonly dot = viewChild<ElementRef<HTMLElement>>("dot")
  private readonly uid = useId("radio")
  protected readonly descriptionId = useId("radio-description")
  protected readonly text = computed(() => this.labelTemplate() ?? this.label())
  protected readonly detail = computed(() => this.descriptionTemplate() ?? this.description())
  readonly checked = computed(() => this.root.value() === this.value())
  readonly off = computed(() => this.root.disabled() || this.disabled())
  protected readonly initial = useInitial(this.checked)
  protected readonly present = usePresence(this.checked, () => this.dot()?.nativeElement)
  protected readonly controlId = computed(() => this.id() ?? (this.text() ? this.uid : undefined))
  protected readonly describedBy = computed(() => [this.ariaDescribedby(), this.text() && this.detail() ? this.descriptionId : null].filter(Boolean).join(" ") || null)
  protected readonly buttonClasses = computed(() => cn(radioGroupItemClassName, !this.text() && this.class()))
  protected readonly rowClasses = computed(() => cn(this.root.variant() === "card" && radioGroupCardClassName, this.class()))
  protected readonly indicatorClasses = radioGroupIndicatorClassName

  ngOnInit() {
    // Join after required inputs are bound so RadioGroup.tabStop never reads an unset value() across @for siblings.
    this.root.collection.join(this, this.destroyRef)
  }

  get native() {
    return this.nativeRef()?.nativeElement
  }

  protected press(event: Event) {
    if (!event.defaultPrevented) this.root.pick(this.value())
  }
}
