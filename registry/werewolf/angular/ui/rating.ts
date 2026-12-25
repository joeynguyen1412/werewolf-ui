import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, booleanAttribute, computed, effect, inject, input, model, numberAttribute, signal, viewChild } from "@angular/core"
import IconStar from "@tabler/icons-angular/icons/IconStar"
import IconStarFilled from "@tabler/icons-angular/icons/IconStarFilled"

import { useAgentControl, type AgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { FormPart, useFormReset } from "@/registry/werewolf/angular/lib/form"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Rest } from "@/registry/werewolf/angular/lib/part"
import { rovingKeydown } from "@/registry/werewolf/angular/lib/roving-focus"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/rating.spec.json. Half-step choices are adjacent radio regions in each star's target cell.
export const ratingRootClassName = "flex w-fit items-center gap-xs"

export const ratingItemClassName = [
  "relative inline-flex size-4 min-h-(--size-target-min) min-w-(--size-target-min) shrink-0 items-center justify-center rounded-inner",
  "in-data-read-only:min-h-(--size-target-min)",
].join(" ")

export const ratingOptionClassName = [
  "absolute inset-y-0 w-1/2 border-0 bg-transparent outline-hidden",
  "focus-visible:focus-ring disabled:pointer-events-none",
].join(" ")

export const ratingGlyphClassName = [
  "stroke-icon-secondary transition-[fill,stroke] duration-fast ease-standard",
  "in-data-[state=checked]:fill-warning in-data-[state=checked]:stroke-warning",
  "in-data-[state=hovered]:fill-warning in-data-[state=hovered]:stroke-warning",
  "in-data-[state=disabled]:stroke-icon-disabled",
  "in-data-[state=checkedhover]:fill-warning in-data-[state=checkedhover]:stroke-warning",
  "in-data-[state=checkeddisabled]:fill-icon-disabled in-data-[state=checkeddisabled]:stroke-icon-disabled",
].join(" ")

export function formatRatingNumber(value: number, locale: string) {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)
}

export function defaultItemLabel(value: number, max: number, locale: string) {
  const formatted = formatRatingNumber(value, locale)
  const formattedMax = formatRatingNumber(max, locale)
  return locale.toLowerCase().startsWith("vi") ? `${formatted} trên ${formattedMax} sao` : `${formatted} of ${formattedMax} stars`
}

export function defaultValueText(value: number, max: number, locale: string) {
  if (value === 0) return locale.toLowerCase().startsWith("vi") ? "Chưa có đánh giá" : "No rating yet"
  const formatted = formatRatingNumber(value, locale)
  const formattedMax = formatRatingNumber(max, locale)
  return locale.toLowerCase().startsWith("vi")
    ? `Đánh giá ${formatted} trên ${formattedMax} sao`
    : `Rated ${formatted} of ${formattedMax} stars`
}

@Component({
  selector: "span[wwRatingStar]",
  imports: [Icon],
  template: `
    @if (fraction() > 0 && fraction() < 1) {
      <svg [wwIcon]="IconStar" [size]="size()" [class]="glyphClasses" [style.color]="disabled() ? 'var(--color-icon-disabled)' : 'var(--color-warning)'" [style.fill]="'url(#' + fillId + ')'">
        <defs>
          <linearGradient [attr.id]="fillId" [attr.x1]="rtl() ? 1 : 0" [attr.x2]="rtl() ? 0 : 1" y1="0" y2="0">
            <stop [attr.offset]="fraction() * 100 + '%'" stop-color="currentColor" />
            <stop [attr.offset]="fraction() * 100 + '%'" stop-color="transparent" />
          </linearGradient>
        </defs>
      </svg>
    } @else {
      <svg [wwIcon]="fraction() >= 1 ? IconStarFilled : IconStar" [size]="size()" [class]="glyphClasses"></svg>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-slot": "rating-icon", "aria-hidden": "true" },
})
export class RatingStar {
  /** How much of the star is filled, from 0 to 1. */
  readonly fraction = input.required<number>()
  readonly size = input.required<number>()
  readonly rtl = input(false)
  readonly disabled = input(false)
  protected readonly fillId = useId("rating-star")
  protected readonly glyphClasses = ratingGlyphClassName
  protected readonly IconStar = IconStar
  protected readonly IconStarFilled = IconStarFilled
}

/** `<ww-rating [(value)]="score" aria-label="Rate your stay" />` */
@Component({
  selector: "ww-rating",
  imports: [RatingStar, Rest],
  template: `
    @if (readonly()) {
      <div #root [attr.id]="id()" [attr.dir]="shownDir()" role="img" [attr.aria-label]="formatValue(selected())" data-slot="rating" data-read-only="true" [class]="classes()" [wwRest]="rest">
        @for (star of stars(); track star.value) {
          <span data-slot="rating-item" [class]="itemClasses()" [attr.data-state]="star.state">
            <span wwRatingStar [fraction]="star.shown" [size]="starSize()" [rtl]="rtl()" [disabled]="disabled()"></span>
          </span>
        }
      </div>
    } @else {
      <div
        #root
        [attr.id]="id()"
        role="radiogroup"
        data-slot="rating"
        data-roving-group=""
        [attr.aria-required]="required()"
        [attr.aria-invalid]="showInvalid()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="ariaDescribedby()"
        [attr.dir]="shownDir()"
        [attr.data-disabled]="disabled() ? '' : null"
        [class]="classes()"
        [wwRest]="rest"
        (keydown)="keydown($event)"
        (pointerleave)="hovered.set(null)"
        (focusout)="left($event)"
      >
        @for (star of stars(); track star.value) {
          <span data-slot="rating-item" [class]="itemClasses()" [attr.data-state]="star.state">
            <span wwRatingStar [fraction]="star.shown" [size]="starSize()" [rtl]="rtl()" [disabled]="disabled()"></span>
            @for (option of star.options; track option.value) {
              @let on = selected() === option.value;
              <button
                type="button"
                role="radio"
                data-slot="rating-option"
                [attr.aria-checked]="on"
                [attr.data-state]="on ? 'checked' : 'unchecked'"
                [attr.data-disabled]="disabled() ? '' : null"
                [disabled]="disabled()"
                [value]="option.value"
                [attr.aria-label]="formatItem(option.value)"
                [attr.tabindex]="tabStop() === option.value ? 0 : -1"
                [class]="optionClasses(option.lower)"
                (click)="pick(option.value)"
                (keydown.enter)="$event.preventDefault()"
                (pointerenter)="hover(option.value)"
                (focus)="hovered.set(null)"
              ></button>
              <!-- Takes part in a form like a native radio: the button is what people press. -->
              <input
                type="radio"
                aria-hidden="true"
                tabindex="-1"
                style="position: absolute; pointer-events: none; opacity: 0; margin: 0; transform: translateX(-100%)"
                [attr.name]="name()"
                [value]="option.value"
                [checked]="on"
                [required]="required()"
                [disabled]="disabled()"
              />
            }
          </span>
        }
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Rating extends FormPart {
  /** The score: bind it with [(value)], or pass it with onValueChange. 0 is no rating. */
  readonly value = model(0)
  /** Stars, a whole number from 1 to 10. */
  readonly max = input(5, { transform: numberAttribute })
  readonly size = input<"sm" | "md" | "lg">("md")
  readonly readonly = input(false, { transform: booleanAttribute })
  readonly allowHalf = input(false, { transform: booleanAttribute })
  /** The name of each choice. Default "{value} of {max} stars", in Vietnamese for a vi locale. */
  readonly itemLabel = input<(value: number, max: number) => string>()
  /** The read-only name. Default "Rated {value} of {max} stars", or "No rating yet" at 0. */
  readonly valueText = input<(value: number, max: number) => string>()
  /** The language of the default labels. Default: the page's lang. */
  readonly locale = input<string>()
  readonly dir = input<"ltr" | "rtl">()

  private readonly root = viewChild<ElementRef<HTMLElement>>("root")
  private readonly injector = inject(Injector)
  private readonly pageLocale = signal("en")
  private readonly pageDirection = signal<"ltr" | "rtl">("ltr")
  protected readonly hovered = signal<number | null>(null)
  protected readonly shownDir = computed(() => this.dir() ?? this.pageDirection())
  protected readonly rtl = computed(() => this.shownDir() === "rtl")
  private readonly step = computed(() => (this.allowHalf() ? 0.5 : 1))
  protected readonly selected = computed(() => this.value() ?? 0)
  private readonly values = computed(() => Array.from({ length: this.max() * (this.allowHalf() ? 2 : 1) }, (_, index) => (index + 1) * this.step()))
  protected readonly starSize = computed(() => (this.size() === "lg" ? 20 : 16))
  // The option that is picked holds the group's Tab stop, or the first one while nothing is picked.
  protected readonly tabStop = computed(() => this.selected() || this.values()[0])
  protected readonly stars = computed(() =>
    Array.from({ length: this.max() }, (_, index) => {
      const value = index + 1
      const hover = this.hovered()
      const picked = Math.max(0, Math.min(1, this.selected() - index))
      const shown = Math.max(0, Math.min(1, (hover ?? this.selected()) - index))
      const checked = picked > 0 && shown > 0
      const hovered = hover !== null && shown > 0
      const disabled = this.disabled()
      const state = disabled && checked ? "checkeddisabled" : disabled ? "disabled" : checked && hovered ? "checkedhover" : hovered ? "hovered" : checked ? "checked" : "default"
      const options = this.values()
        .filter((next) => Math.ceil(next) === value)
        .map((next) => ({ value: next, lower: this.allowHalf() && next < value }))
      return { value, shown, state, options }
    }),
  )
  protected readonly classes = computed(() => cn(ratingRootClassName, this.class()))
  protected readonly itemClasses = computed(() => cn(ratingItemClassName, this.size() === "lg" && "size-5"))

  constructor() {
    super()
    const root = () => this.root()?.nativeElement
    effect(() => {
      const max = this.max()
      if (!Number.isInteger(max) || max < 1 || max > 10) throw new RangeError("Rating max must be an integer from 1 to 10")
      const selected = this.selected()
      if (!Number.isFinite(selected) || selected < 0 || selected > max) throw new RangeError(`Rating value must be between 0 and ${max}`)
      if (!this.isStep(selected) && !this.readonly()) throw new RangeError(`Rating value must be between 0 and ${max} in ${this.allowHalf() ? "half" : "whole"} steps`)
    })
    afterNextRender(() => {
      const page = document.documentElement
      if (page.lang) this.pageLocale.set(page.lang)
      const parent = root()?.parentElement
      const direction = parent ? getComputedStyle(parent).direction : page.dir
      this.pageDirection.set(direction === "rtl" ? "rtl" : "ltr")
    })
    useFormReset(
      root,
      this.value,
      (initial) => {
        if (!this.readonly()) this.value.set(initial)
      },
      (initial) => {
        for (const radio of this.radios()) radio.defaultChecked = radio.value === String(initial)
      },
    )
    useAgentControl((): AgentControl => ({
      kind: "rating",
      element: () => root() ?? null,
      state: () => ({ value: this.selected(), max: this.max(), step: this.step(), ...(this.readonly() ? { readOnly: true } : {}) }),
      actions: this.readonly()
        ? {}
        : {
            setValue: ({ value }) => {
              if (typeof value !== "number" || !this.isStep(value)) throw new Error(`Expected a number from 0 to ${this.max()} in ${this.allowHalf() ? "half" : "whole"} steps.`)
              this.value.set(value)
            },
          },
    }))
  }

  private isStep(value: number) {
    const steps = value / this.step()
    return Number.isFinite(value) && value >= 0 && value <= this.max() && Math.abs(steps - Math.round(steps)) < 1e-8
  }
  private radios() {
    return Array.from(this.root()?.nativeElement.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [])
  }
  private readonly localeName = computed(() => this.locale() ?? this.pageLocale())
  protected formatItem(value: number) {
    return this.itemLabel()?.(value, this.max()) ?? defaultItemLabel(value, this.max(), this.localeName())
  }
  protected formatValue(value: number) {
    return this.valueText()?.(value, this.max()) ?? defaultValueText(value, this.max(), this.localeName())
  }
  protected optionClasses(lower: boolean) {
    return cn(ratingOptionClassName, lower ? "start-0" : "end-0", !this.allowHalf() && "start-0 w-full")
  }

  protected hover(value: number) {
    if (!this.disabled()) this.hovered.set(value)
  }

  protected pick(value: number) {
    if (this.disabled() || value === this.selected()) return
    this.value.set(value)
    // A form that listens for input or change hears a pick, as it would from a native control.
    afterNextRender(
      () => {
        const radio = this.radios().find((option) => option.value === String(value))
        for (const type of ["input", "change"]) radio?.dispatchEvent(new Event(type, { bubbles: true }))
      },
      { injector: this.injector },
    )
  }

  // The arrow keys, Home and End move between the choices and pick the one they land on, as native radios do.
  protected keydown(event: KeyboardEvent) {
    if (event.defaultPrevented || this.disabled()) return
    const option = rovingKeydown(event, event.currentTarget as HTMLElement, { items: "[role=radio]", orientation: "both", loop: true, dir: this.shownDir() })
    if (option) this.pick(Number((option as HTMLButtonElement).value))
  }

  protected left(event: FocusEvent) {
    if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) this.leave()
  }
}
