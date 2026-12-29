import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DOCUMENT, Directive, ElementRef, TemplateRef, afterRenderEffect, booleanAttribute, computed, effect, inject, input, model, signal, untracked, viewChild, type AfterContentChecked } from "@angular/core"
import IconCheck from "@tabler/icons-angular/icons/IconCheck"
import IconChevronDown from "@tabler/icons-angular/icons/IconChevronDown"

import { comboboxControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { Collection } from "@/registry/werewolf/angular/lib/collection"
import { ContentWords } from "@/registry/werewolf/angular/lib/content"
import { FormPart } from "@/registry/werewolf/angular/lib/form"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Layer, OVERLAY_ROOT, Portal, useFloating } from "@/registry/werewolf/angular/lib/overlay"
import { Rest, listenAfterApp } from "@/registry/werewolf/angular/lib/part"
import { inputGroupVariants, inputInGroupClassName } from "@/registry/werewolf/angular/ui/input"
import { selectContentClassName, selectIndicatorClassName, selectItemClassName, selectLabelClassName } from "@/registry/werewolf/angular/ui/select"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/combobox.spec.json. A text field with Input's box and a caret, over Select's list:
// typing filters the options, the arrow keys move through them and Enter picks one.
export const comboboxListClassName =
  "max-h-[min(18rem,calc(var(--combobox-available-height,18rem)-2*var(--spacing-xs)-2*var(--border-width)))] overflow-y-auto outline-hidden"

// Reserve the edge margin and field gap, then keep the options scrollable in that space.
export const comboboxContentClassName = cn(selectContentClassName, "max-h-(--combobox-available-height)")

export const comboboxItemClassName = cn(selectItemClassName, "data-disabled:pointer-events-none data-disabled:text-text-disabled")

// Shown when the text matches no option.
export const comboboxEmptyClassName = "px-sm py-sm text-sm text-text-secondary"

// spacing-xs (4px) between the field and the list, spacing-sm (8px) from the edge of the screen.
export const COMBOBOX_SIDE_OFFSET = 4

export const COMBOBOX_COLLISION_PADDING = 8

// What typing is matched on: no letter case and no Latin accents. Marks of other scripts count. Unicode keeps đ whole.
const fold = (text: string) => text.toLowerCase().normalize("NFD").replace(/(\p{sc=Latn})[\u0300-\u036f]+/gu, "$1").replace(/đ/g, "d").normalize()

/** Options under a heading: `<ww-combobox-group heading="Asia">`. */
@Directive({ selector: "ww-combobox-group" })
export class ComboboxGroup {
  /** The heading over the group's options. */
  readonly heading = input.required<string>()
}

/** An option. It draws nothing here: the Combobox lists it and draws its content in the list. */
@Component({
  selector: "ww-combobox-item",
  template: "<ng-template #label><ng-content /></ng-template>",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComboboxItem implements AfterContentChecked {
  /** What the Combobox holds once this option is picked. */
  readonly value = input.required<string>()
  /** The text typing matches and the field shows once picked, when the option holds more than its text. */
  readonly textValue = input<string>()
  readonly disabled = input(false, { transform: booleanAttribute })

  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  readonly group = inject(ComboboxGroup, { optional: true })
  readonly label = viewChild.required<TemplateRef<unknown>>("label")
  private readonly words = new ContentWords(this.label)
  readonly text = computed(() => this.textValue() ?? this.words.text())

  constructor() {
    const combobox = inject(Combobox, { optional: true })
    if (!combobox) throw new Error("ComboboxItem must be inside Combobox")
    combobox.collection.join(this)
  }

  ngAfterContentChecked() {
    if (this.textValue() === undefined) this.words.read()
  }
}

/** A layer around the listbox, not a dialog: focus never moves into it, and a press on the field is not outside. */
@Component({
  selector: "ww-combobox-panel",
  // A press anywhere in the list keeps focus in the field, so typing goes on.
  template: `<div #panel (mousedown)="$event.preventDefault()" data-slot="combobox-content" role="presentation" [attr.data-state]="combobox.open() ? 'open' : 'closed'" [class]="classes" [style.width.px]="combobox.width()" [style.--combobox-available-height]="combobox.availableHeight() + 'px'"><ng-content /></div>`,
  providers: [Layer],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class ComboboxPanel {
  protected readonly combobox = inject(Combobox)
  protected readonly classes = comboboxContentClassName
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>("panel")

  constructor() {
    const { combobox } = this
    const element = () => this.panel().nativeElement
    inject(Layer).listen({
      element,
      outside: (event) => {
        if (!combobox.box().nativeElement.contains(event.target as Node)) combobox.setOpen(false)
      },
    })
    useFloating({
      anchor: () => combobox.box().nativeElement,
      content: element,
      side: () => "bottom",
      align: () => "start",
      sideOffset: () => COMBOBOX_SIDE_OFFSET,
      collisionPadding: () => COMBOBOX_COLLISION_PADDING,
    })
  }
}

/**
 * A field that filters a list as you type:
 * `<ww-combobox aria-label="Country" emptyText="No country found." [(value)]="country"><ww-combobox-item value="vn">Vietnam</ww-combobox-item></ww-combobox>`.
 */
@Component({
  selector: "ww-combobox",
  imports: [ComboboxPanel, Icon, NgTemplateOutlet, Portal, Rest],
  template: `
    <ng-template #option let-item>
      <!-- The keys that move between options go to the field. -->
      <li
        role="option"
        data-slot="combobox-item"
        [id]="idOf(item)"
        [attr.aria-selected]="item === selected()"
        [attr.aria-disabled]="item.disabled() || null"
        [attr.data-disabled]="item.disabled() ? '' : null"
        [attr.data-highlighted]="item === active() ? '' : null"
        [class]="itemClasses"
        (pointermove)="item.disabled() || highlighted.set(item.value())"
        (click)="item.disabled() || pick(item)"
      ><ng-container [ngTemplateOutlet]="item.label()" />@if (item === selected()) {<span data-slot="combobox-indicator" [class]="indicatorClasses"><svg [wwIcon]="IconCheck" size="16"></svg></span>}</li>
    </ng-template>
    <div #box data-slot="combobox" [attr.data-size]="size()" [class]="classes()" (mousedown)="boxMousedown($event)">
      <span hidden><ng-content /></span>
      <!-- The default follows the value, so a form reset leaves the text in step with what is submitted. -->
      <input
        #input
        role="combobox"
        data-slot="combobox-input"
        aria-autocomplete="list"
        autocomplete="off"
        [attr.id]="id() ?? null"
        [attr.placeholder]="placeholder() ?? null"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="ariaDescribedby()"
        [attr.aria-invalid]="showInvalid()"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="listId"
        [attr.aria-activedescendant]="open() && active() ? idOf(active()!) : null"
        [value]="text()"
        [defaultValue]="text()"
        [disabled]="disabled()"
        [required]="required()"
        [class]="inputClasses"
        [wwRest]="rest"
        (input)="typed($event)"
        (click)="open() || openAt('selected')"
        (mousedown)="pressed($event)"
        (focus)="focused()"
        (mouseup)="released($event)"
        (blur)="pressing = false; picked = null; leave()"
      />
      <svg [wwIcon]="IconChevronDown" [size]="size() === 'xl' ? 20 : 16" aria-hidden="true"></svg>
      @if (name(); as name) {<input type="hidden" [name]="name" [value]="value() || ''" [disabled]="disabled()" />}
    </div>
    <ww-combobox-panel *wwPortal>
      <ul [id]="listId" role="listbox" [class]="listClasses">
        @for (group of groups(); track group.heading) {
          @if (group.heading) {
            <li role="presentation">
              <ul role="group" [attr.aria-label]="group.heading">
                <li role="presentation" aria-hidden="true" data-slot="combobox-label" [class]="labelClasses">{{ group.heading }}</li>
                @for (item of group.items; track item.value()) {<ng-container [ngTemplateOutlet]="option" [ngTemplateOutletContext]="{ $implicit: item }" />}
              </ul>
            </li>
          } @else {
            @for (item of group.items; track item.value()) {<ng-container [ngTemplateOutlet]="option" [ngTemplateOutletContext]="{ $implicit: item }" />}
          }
        }
      </ul>
      @if (!shown().length) {<p data-slot="combobox-empty" role="status" [class]="emptyClasses">{{ emptyText() }}</p>}
    </ww-combobox-panel>
  `,
  providers: [{ provide: OVERLAY_ROOT, useExisting: Combobox }],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Combobox extends FormPart {
  /** The picked value: bind it with [(value)]. */
  readonly value = model("")
  /** Whether the list is open: bind it with [(open)]. */
  readonly open = model(false)
  /** What the list says when the text matches no option: "No country found." */
  readonly emptyText = input.required<string>()
  readonly placeholder = input<string>()
  readonly size = input<"sm" | "md" | "lg" | "xl">("md")

  readonly collection = new Collection<ComboboxItem>()
  // The text the user typed; null while they haven't, so the field shows the picked option.
  private readonly query = signal<string | null>(null)
  // undefined: a person opened the list before it had an option, so the first to arrive takes the highlight.
  protected readonly highlighted = signal<string | null | undefined>(null)
  /** The list is as wide as the field. */
  readonly width = signal<number | undefined>(undefined)
  readonly availableHeight = signal(0)
  protected readonly listId = useId("combobox")

  protected readonly selected = computed(() => this.collection.items().find((item) => item.value() === this.value()))
  protected readonly text = computed(() => this.query() ?? this.selected()?.text() ?? "")
  protected readonly shown = computed(() => {
    const query = fold(this.query() ?? "")
    return this.collection.items().filter((item) => !query || fold(item.text()).includes(query))
  })
  private readonly enabled = computed(() => this.shown().filter((item) => !item.disabled()))
  protected readonly groups = computed(() => {
    const groups = new Map<string | undefined, ComboboxItem[]>()
    for (const item of this.shown()) {
      const heading = item.group?.heading()
      groups.set(heading, [...(groups.get(heading) ?? []), item])
    }
    return [...groups].map(([heading, items]) => ({ heading, items }))
  })

  // When the highlighted option is removed, filtered out or disabled, the first match takes its place.
  protected readonly active = computed(
    () => this.enabled().find((item) => item.value() === this.highlighted()) ?? (this.query() !== null || this.highlighted() !== null ? this.enabled()[0] : undefined),
  )
  // A press is bringing focus: its release decides what is selected.
  protected pressing = false
  // The field's text as selected by a pick with Enter, until the person does something else; otherwise null.
  protected picked: string | null = null

  readonly box = viewChild.required<ElementRef<HTMLElement>>("box")
  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>("input")
  private readonly page = inject(DOCUMENT)

  protected readonly classes = computed(() => cn(inputGroupVariants({ size: this.size() }), this.class()))
  protected readonly inputClasses = inputInGroupClassName
  protected readonly listClasses = comboboxListClassName
  protected readonly itemClasses = comboboxItemClassName
  protected readonly labelClasses = selectLabelClassName
  protected readonly indicatorClasses = selectIndicatorClassName
  protected readonly emptyClasses = comboboxEmptyClassName
  protected readonly IconCheck = IconCheck
  protected readonly IconChevronDown = IconChevronDown

  constructor() {
    super()
    useAgentControl(() =>
      comboboxControl({
        input: () => this.inputRef().nativeElement,
        value: this.value(),
        options: this.collection.items().map((item) => ({ value: item.value(), label: item.text(), disabled: item.disabled() })),
        onSelect: (picked) => {
          const item = this.collection.items().find((option) => option.value() === picked.value)
          if (item) this.pick(item)
        },
        onClear: () => {
          this.value.set("")
          this.setOpen(false)
        },
      }),
    )
    effect(() => {
      // A disabled field has no list, and the app is told so.
      if (this.disabled() && this.open()) this.open.set(false)
      if (!this.open()) {
        untracked(() => {
          this.setQuery(null)
          if (this.highlighted() === undefined) this.highlighted.set(null)
        })
      }
    })
    // The app can change the text after a pick, and it stays selected, so typing replaces it.
    afterRenderEffect(() => {
      this.text()
      if (this.picked !== null && this.picked !== this.element.value) this.selectPicked()
    })
    // Kept, so it stays on its option when others arrive in front of it. The list shows it from the top.
    // After render, when every item has its value.
    afterRenderEffect(() => {
      const next = this.active()
      if (!this.open() || !next) return
      untracked(() => {
        if (next.value() === this.highlighted()) return
        this.highlighted.set(next.value())
        this.page.getElementById(this.listId)?.scrollTo?.(0, 0)
      })
    })
    // After the app's own (keydown), which can keep a key.
    listenAfterApp("keydown", (event) => this.keydown(event))
    afterRenderEffect((onCleanup) => {
      if (!this.open()) return
      this.width.set(this.box().nativeElement.offsetWidth)
      const measure = () => this.measure()
      measure()
      const listening = new AbortController()
      const { signal } = listening
      const view = this.page.defaultView
      view?.addEventListener("resize", measure, { signal })
      view?.addEventListener("scroll", measure, { signal, capture: true })
      view?.visualViewport?.addEventListener("resize", measure, { signal })
      view?.visualViewport?.addEventListener("scroll", measure, { signal })
      onCleanup(() => listening.abort())
    })
  }

  /** The `<input>` itself. */
  get element() {
    return this.inputRef().nativeElement
  }
  focus(options?: FocusOptions) {
    this.element.focus(options)
  }

  // The room above or below the field, whichever is more: the list scrolls inside it.
  private measure() {
    const view = this.page.defaultView
    if (!view) return
    const { top, bottom } = this.box().nativeElement.getBoundingClientRect()
    const start = view.visualViewport?.offsetTop ?? 0
    const end = start + (view.visualViewport?.height ?? view.innerHeight)
    this.availableHeight.set(Math.max(0, Math.max(top - start, end - bottom) - COMBOBOX_SIDE_OFFSET - COMBOBOX_COLLISION_PADDING))
  }

  protected idOf(item: ComboboxItem) {
    return `${this.listId}_${this.collection.items().indexOf(item)}`
  }
  private setQuery(query: string | null) {
    if (this.query() === query) return
    this.query.set(query)
    // Text typed and dropped before the next redraw would be left in the field.
    if (this.element.value !== this.text()) this.element.value = this.text()
  }
  setOpen(open: boolean) {
    if (!open) this.setQuery(null)
    this.open.set(open)
  }
  protected pick(item: ComboboxItem) {
    this.value.set(item.value())
    this.setOpen(false)
  }
  protected openAt(start: "selected" | "last") {
    this.setOpen(true)
    const selected = this.selected()
    const enabled = this.enabled()
    this.highlighted.set((start === "last" ? enabled.at(-1) : selected && !selected.disabled() ? selected : enabled[0])?.value())
  }

  // Up and down move through the options that can be picked; with none highlighted, down starts at the first.
  private move(by: 1 | -1) {
    const enabled = this.enabled()
    const at = enabled.indexOf(this.active()!)
    const next = enabled[at < 0 ? (by > 0 ? 0 : enabled.length - 1) : Math.min(Math.max(at + by, 0), enabled.length - 1)]
    if (!next) return
    this.highlighted.set(next.value())
    this.page.getElementById(this.idOf(next))?.scrollIntoView?.({ block: "nearest" })
  }

  // A press on the box or the caret focuses the field and opens or closes the list.
  protected boxMousedown(event: MouseEvent) {
    if (this.disabled() || event.target === this.element) return
    event.preventDefault()
    this.element.focus()
    if (this.open()) this.setOpen(false)
    else this.openAt("selected")
  }
  private selectPicked() {
    const field = this.element
    if (!field.matches(":focus")) return
    field.select()
    this.picked = field.value
  }
  protected pressed(event: MouseEvent) {
    const field = this.element
    this.picked = null
    this.pressing = event.button === 0 && !field.matches(":focus")
    // The selection of an earlier focus would be dragged as text, not replaced by this press.
    if (this.pressing) field.ownerDocument.getSelection()?.removeAllRanges()
  }
  // Taking focus selects the text, so typing replaces it. A press that dragged over part of it keeps that.
  protected focused() {
    if (!this.pressing && !(this.open() && this.query() !== null) && this.element.matches(":focus")) this.element.select()
  }
  protected released(event: MouseEvent) {
    const field = this.element
    if (this.pressing && field.selectionStart === field.selectionEnd && field.matches(":focus")) {
      event.preventDefault()
      field.select()
    }
    this.pressing = false
  }
  protected typed(event: Event) {
    this.picked = null
    this.query.set((event.target as HTMLInputElement).value)
    this.open.set(true)
    this.highlighted.set(this.enabled()[0]?.value() ?? null)
  }
  protected keydown(event: KeyboardEvent) {
    const { key } = event
    this.picked = null
    // While an input method composes, its keys are its own. Safari sends the Enter that ends it afterwards, as 229.
    if (event.target !== this.element || this.disabled() || event.isComposing || event.keyCode === 229) return
    const down = key === "ArrowDown"
    if (down || key === "ArrowUp") {
      event.preventDefault()
      if (this.open()) this.move(down ? 1 : -1)
      else this.openAt(down ? "selected" : "last")
      return
    }
    if (!this.open()) return
    const active = this.active()
    if (key === "Enter") {
      // Also with nothing highlighted, so an open list never submits the form.
      event.preventDefault()
      if (!active) return
      this.pick(active)
      this.selectPicked()
    } else if (key === "Escape") {
      event.preventDefault()
      this.setOpen(false)
    } else if (key === "Tab") this.setOpen(false)
  }
}
