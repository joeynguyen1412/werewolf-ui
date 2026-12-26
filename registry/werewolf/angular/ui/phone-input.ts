import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, afterRenderEffect, computed, forwardRef, inject, input, model, signal, viewChild, booleanAttribute } from "@angular/core"
import IconCheck from "@tabler/icons-angular/icons/IconCheck"
import IconChevronDown from "@tabler/icons-angular/icons/IconChevronDown"
import IconSearch from "@tabler/icons-angular/icons/IconSearch"
import { cva, type VariantProps } from "class-variance-authority"

import { fieldControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { FormPart, useFormReset } from "@/registry/werewolf/angular/lib/form"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Layer, OVERLAY_ROOT, Portal, useFloating } from "@/registry/werewolf/angular/lib/overlay"
import { Rest } from "@/registry/werewolf/angular/lib/part"
import { Logo } from "@/registry/werewolf/angular/ui/logo"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldHasFocusClassName,
  fieldHasDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"
import { cn } from "@/registry/werewolf/lib/utils"

type FlagCode = NonNullable<ReturnType<Logo["country"]>>

export type PhoneCountryCode = Uppercase<Exclude<FlagCode, "eu">>

export type PhoneCountry = {
  code: PhoneCountryCode
  name: string
  dialCode: string
}

// Every country in flag-data.ts (excluding the EU regional emblem) so every row has an inline 4:3 flag.
export const PHONE_COUNTRIES: readonly PhoneCountry[] = [
  { code: "AR", name: "Argentina", dialCode: "+54" },
  { code: "AU", name: "Australia", dialCode: "+61" },
  { code: "AT", name: "Austria", dialCode: "+43" },
  { code: "BD", name: "Bangladesh", dialCode: "+880" },
  { code: "BE", name: "Belgium", dialCode: "+32" },
  { code: "BR", name: "Brazil", dialCode: "+55" },
  { code: "BG", name: "Bulgaria", dialCode: "+359" },
  { code: "KH", name: "Cambodia", dialCode: "+855" },
  { code: "CA", name: "Canada", dialCode: "+1" },
  { code: "CL", name: "Chile", dialCode: "+56" },
  { code: "CN", name: "China", dialCode: "+86" },
  { code: "CO", name: "Colombia", dialCode: "+57" },
  { code: "CZ", name: "Czechia", dialCode: "+420" },
  { code: "DK", name: "Denmark", dialCode: "+45" },
  { code: "EG", name: "Egypt", dialCode: "+20" },
  { code: "ET", name: "Ethiopia", dialCode: "+251" },
  { code: "FI", name: "Finland", dialCode: "+358" },
  { code: "FR", name: "France", dialCode: "+33" },
  { code: "DE", name: "Germany", dialCode: "+49" },
  { code: "GH", name: "Ghana", dialCode: "+233" },
  { code: "GR", name: "Greece", dialCode: "+30" },
  { code: "HK", name: "Hong Kong", dialCode: "+852" },
  { code: "HU", name: "Hungary", dialCode: "+36" },
  { code: "IS", name: "Iceland", dialCode: "+354" },
  { code: "IN", name: "India", dialCode: "+91" },
  { code: "ID", name: "Indonesia", dialCode: "+62" },
  { code: "IQ", name: "Iraq", dialCode: "+964" },
  { code: "IE", name: "Ireland", dialCode: "+353" },
  { code: "IL", name: "Israel", dialCode: "+972" },
  { code: "IT", name: "Italy", dialCode: "+39" },
  { code: "JP", name: "Japan", dialCode: "+81" },
  { code: "KE", name: "Kenya", dialCode: "+254" },
  { code: "LA", name: "Laos", dialCode: "+856" },
  { code: "MY", name: "Malaysia", dialCode: "+60" },
  { code: "MA", name: "Morocco", dialCode: "+212" },
  { code: "MM", name: "Myanmar", dialCode: "+95" },
  { code: "NP", name: "Nepal", dialCode: "+977" },
  { code: "NL", name: "Netherlands", dialCode: "+31" },
  { code: "NZ", name: "New Zealand", dialCode: "+64" },
  { code: "NG", name: "Nigeria", dialCode: "+234" },
  { code: "NO", name: "Norway", dialCode: "+47" },
  { code: "PK", name: "Pakistan", dialCode: "+92" },
  { code: "PE", name: "Peru", dialCode: "+51" },
  { code: "PH", name: "Philippines", dialCode: "+63" },
  { code: "PL", name: "Poland", dialCode: "+48" },
  { code: "PT", name: "Portugal", dialCode: "+351" },
  { code: "QA", name: "Qatar", dialCode: "+974" },
  { code: "RO", name: "Romania", dialCode: "+40" },
  { code: "RU", name: "Russia", dialCode: "+7" },
  { code: "SG", name: "Singapore", dialCode: "+65" },
  { code: "SK", name: "Slovakia", dialCode: "+421" },
  { code: "SI", name: "Slovenia", dialCode: "+386" },
  { code: "ZA", name: "South Africa", dialCode: "+27" },
  { code: "KR", name: "South Korea", dialCode: "+82" },
  { code: "SE", name: "Sweden", dialCode: "+46" },
  { code: "CH", name: "Switzerland", dialCode: "+41" },
  { code: "TW", name: "Taiwan", dialCode: "+886" },
  { code: "TZ", name: "Tanzania", dialCode: "+255" },
  { code: "TH", name: "Thailand", dialCode: "+66" },
  { code: "TR", name: "Turkey", dialCode: "+90" },
  { code: "UA", name: "Ukraine", dialCode: "+380" },
  { code: "AE", name: "United Arab Emirates", dialCode: "+971" },
  { code: "GB", name: "United Kingdom", dialCode: "+44" },
  { code: "US", name: "United States", dialCode: "+1" },
  { code: "UY", name: "Uruguay", dialCode: "+598" },
  { code: "VE", name: "Venezuela", dialCode: "+58" },
  { code: "VN", name: "Vietnam", dialCode: "+84" },
]

const COUNTRIES_BY_CODE = new Map(PHONE_COUNTRIES.map((country) => [country.code, country]))

// Token bindings mirror components/phone-input.spec.json. The group draws the unified raised field box so focus,
// disabled and invalid states stay synchronized across the country trigger and phone input.
export const phoneInputVariants = cva(
  [
    "flex w-full min-w-0 items-center",
    "rounded-element",
    fieldSurfaceClassName,
    "font-sans text-input text-text-primary",
    // Because transition-colors includes outline-color, listing properties prevents the focus ring from fading in.
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    fieldHoverClassName,
    fieldHasFocusClassName,
    fieldHasDisabledClassName,
    "has-aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "h-element-sm",
        md: "h-element-md",
        lg: "h-element-lg",
        xl: "h-element-xl",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

export const phoneCountryTriggerVariants = cva(
  [
    "relative flex h-full shrink-0 items-center justify-center rounded-s-element border-e border-border bg-transparent",
    "font-sans text-input text-text-primary tabular-nums select-none",
    // Extend touch target to size-target-min without inflating visual height on sm/md.
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    "transition-control duration-fast ease-standard",
    "hover:overlay-hover active:overlay-pressed",
    "outline-hidden focus-visible:focus-ring",
    "[&_svg]:shrink-0",
    "disabled:pointer-events-none disabled:text-text-disabled disabled:[&_[data-slot=logo]]:opacity-disabled",
    "disabled:[&_[data-slot=phone-input-chevron]]:text-icon-disabled",
  ],
  {
    variants: {
      size: {
        sm: "gap-xs px-sm",
        md: "gap-xs px-sm",
        lg: "gap-xs px-md",
        xl: "gap-sm px-lg",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

export const phoneInputPaddingClassNames = {
  sm: "px-md",
  md: "px-md",
  lg: "px-md",
  xl: "px-lg",
} as const

export const phoneInputClassName = [
  "h-full w-full min-w-0 flex-1 rounded-e-element bg-transparent",
  "font-sans text-input text-text-primary",
  "outline-hidden",
  "placeholder:text-text-secondary",
  "disabled:pointer-events-none disabled:text-text-disabled",
].join(" ")

export const phoneCountryContentClassName = [
  "z-popover flex w-panel-popover max-w-[calc(100vw-2*var(--spacing-sm))] flex-col gap-xs",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xs font-sans text-text-primary shadow-med",
  "transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale data-[side=bottom]:origin-top data-[side=top]:origin-bottom",
].join(" ")

export const phoneCountrySearchBoxClassName = [
  "flex h-element-md items-center gap-sm rounded-element px-md font-sans text-input text-text-primary",
  fieldSurfaceClassName,
  "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
  fieldHoverClassName,
  fieldHasFocusClassName,
].join(" ")

export const phoneCountrySearchInputClassName = [
  "h-full w-full min-w-0 flex-1 bg-transparent p-0",
  "font-sans text-input text-text-primary",
  "outline-hidden placeholder:text-text-secondary",
].join(" ")

export const phoneCountryListClassName = "min-h-0 flex-1 max-h-60 overflow-y-auto outline-hidden"

export const phoneCountryItemClassName = [
  "flex h-element-md w-full cursor-default items-center gap-sm select-none",
  "rounded-item px-sm text-sm text-text-primary",
  "outline-hidden data-highlighted:overlay-hover",
].join(" ")

export const phoneCountryIndicatorClassName = "flex shrink-0 items-center text-icon-primary"

export const phoneCountryEmptyClassName = "px-sm py-sm text-sm text-text-secondary"

export type PhoneInputLabels = {
  /** Accessible name for the country selector button and listbox. Default "Country code". */
  countrySelect?: string
  /** Placeholder and accessible name for the country search field. Default "Search countries". */
  searchPlaceholder?: string
  /** Message shown when no country matches the search query. Default "No country found.". */
  emptyText?: string
}

export const DEFAULT_LABELS: Required<PhoneInputLabels> = {
  countrySelect: "Country code",
  searchPlaceholder: "Search countries",
  emptyText: "No country found.",
}

export function normalizeCountryList(allowlist?: readonly string[]): readonly PhoneCountry[] {
  if (!allowlist || allowlist.length === 0) return PHONE_COUNTRIES
  const seen = new Set<PhoneCountryCode>()
  const filtered: PhoneCountry[] = []
  for (const raw of allowlist) {
    const code = raw.trim().toUpperCase() as PhoneCountryCode
    if (seen.has(code)) continue
    const entry = COUNTRIES_BY_CODE.get(code)
    if (entry) {
      seen.add(code)
      filtered.push(entry)
    }
  }
  return filtered.length > 0 ? filtered : PHONE_COUNTRIES
}

export function resolveCountry(raw: string | undefined, available: readonly PhoneCountry[]): PhoneCountry {
  if (raw) {
    const normalized = raw.trim().toUpperCase()
    const match = available.find((item) => item.code === normalized)
    if (match) return match
  }
  return available.find((item) => item.code === "US") ?? available[0]
}

export function formatSubmittedPhone(dialCode: string, nationalValue: string): string {
  const trimmed = nationalValue.trim()
  if (!trimmed) return ""
  if (trimmed.startsWith("+")) return trimmed.replace(/[^\d+]/g, "")
  const digits = trimmed.replace(/\D/g, "")
  return digits ? `${dialCode}${digits}` : `${dialCode}${trimmed}`
}

const POPUP_SIDE_OFFSET = 4

const POPUP_COLLISION_PADDING = 8

// What a search is matched on: no letter case and no Latin accents, and đ as d. Marks of other scripts still count.
const fold = (text: string) => text.toLowerCase().normalize("NFD").replace(/(\p{sc=Latn})[\u0300-\u036f]+/gu, "$1").replace(/đ/g, "d").normalize()

/** The countries to pick from, with a field that searches them. */
@Component({
  selector: "ww-phone-input-list",
  imports: [Icon, Logo],
  template: `
    <div #panel [id]="phone.popupId" role="presentation" data-slot="phone-input-content" [attr.data-state]="phone.open() ? 'open' : 'closed'" [class]="contentClasses" style="max-height: max(120px, var(--ww-available-height))">
      <div data-slot="phone-input-search" [class]="searchClasses">
        <svg [wwIcon]="IconSearch" size="16" aria-hidden="true" class="shrink-0 text-icon-secondary"></svg>
        <input
          #search
          type="text"
          role="combobox"
          data-slot="phone-input-search-input"
          aria-autocomplete="list"
          [attr.aria-expanded]="phone.open()"
          [attr.aria-controls]="phone.listId"
          [attr.aria-activedescendant]="activeDescendant()"
          [attr.aria-label]="phone.words().searchPlaceholder"
          [attr.placeholder]="phone.words().searchPlaceholder"
          [class]="searchInputClasses"
          (input)="find(search.value)"
          (keydown)="keydown($event)"
        />
      </div>
      <ul [id]="phone.listId" role="listbox" [attr.aria-label]="phone.words().countrySelect" [class]="listClasses">
        @for (item of filtered(); track item.code) {
          <!-- Keeps focus in the search input while an option is pressed. The keys that move between options go to the
               search input, which points at the option. -->
          <li
            [id]="idOf(item.code)"
            role="option"
            [attr.aria-selected]="item.code === phone.selected().code"
            [attr.data-highlighted]="item.code === highlighted() ? '' : null"
            data-slot="phone-input-option"
            [class]="itemClasses"
            (mousedown)="$event.preventDefault()"
            (pointermove)="highlighted.set(item.code)"
            (click)="phone.pick(item.code)"
          >
            <ww-logo [country]="flagOf(item.code)" size="sm" />
            <span class="min-w-0 flex-1 truncate">{{ item.name }}</span>
            <span class="shrink-0 text-text-secondary tabular-nums">{{ item.dialCode }}</span>
            @if (item.code === phone.selected().code) {<span data-slot="phone-input-indicator" [class]="indicatorClasses"><svg [wwIcon]="IconCheck" size="16" aria-hidden="true"></svg></span>}
          </li>
        }
      </ul>
      @if (filtered().length === 0) {<p data-slot="phone-input-empty" role="status" [class]="emptyClasses">{{ phone.words().emptyText }}</p>}
    </div>
  `,
  providers: [Layer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class PhoneInputList {
  protected readonly phone = inject(PhoneInput)
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>("panel")
  private readonly search = viewChild.required<ElementRef<HTMLInputElement>>("search")
  private readonly query = signal("")
  protected readonly highlighted = signal<string | null>(this.phone.selected().code)
  protected readonly filtered = computed(() => {
    const query = fold(this.query().trim())
    return query ? this.phone.available().filter((item) => this.matches(item, query)) : this.phone.available()
  })
  protected readonly activeDescendant = computed(() => {
    const code = this.highlighted()
    return code !== null && this.filtered().some((item) => item.code === code) ? this.idOf(code) : null
  })
  protected readonly contentClasses = phoneCountryContentClassName
  protected readonly searchClasses = phoneCountrySearchBoxClassName
  protected readonly searchInputClasses = phoneCountrySearchInputClassName
  protected readonly listClasses = phoneCountryListClassName
  protected readonly itemClasses = phoneCountryItemClassName
  protected readonly indicatorClasses = phoneCountryIndicatorClassName
  protected readonly emptyClasses = phoneCountryEmptyClassName
  protected readonly IconCheck = IconCheck
  protected readonly IconSearch = IconSearch

  constructor() {
    inject(Layer).listen({
      escape: (event) => {
        event.preventDefault()
        event.stopPropagation()
        // Safari's Escape that ends a composition. The layer already leaves the others.
        if (event.keyCode !== 229) this.phone.close(true)
      },
      outside: (event) => {
        if (!this.phone.isTrigger(event.target as Node)) this.phone.close()
      },
    })
    useFloating({
      anchor: () => this.phone.group(),
      content: () => this.panel().nativeElement,
      side: () => "bottom",
      align: () => "start",
      sideOffset: () => POPUP_SIDE_OFFSET,
      collisionPadding: () => POPUP_COLLISION_PADDING,
    })
    afterNextRender(() => this.search().nativeElement.focus({ preventScroll: true }))
  }

  protected idOf(code: string) {
    return `${this.phone.listId}_${code}`
  }
  protected flagOf(code: PhoneCountryCode) {
    return code.toLowerCase() as FlagCode
  }
  private reveal(code: string) {
    this.panel().nativeElement.querySelector(`#${this.idOf(code)}`)?.scrollIntoView?.({ block: "nearest" })
  }
  private matches({ name, code, dialCode }: PhoneCountry, query: string) {
    const digits = query.replace(/^\+/, "")
    return fold(name).includes(query) || code.toLowerCase().includes(query) || dialCode.includes(query) || (digits.length > 0 && dialCode.slice(1).includes(digits))
  }

  protected find(text: string) {
    this.query.set(text)
    this.highlighted.set(text.trim() ? (this.filtered()[0]?.code ?? null) : this.phone.selected().code)
  }
  protected keydown(event: KeyboardEvent) {
    const list = this.filtered()
    const current = list.findIndex((item) => item.code === this.highlighted())
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      const step = event.key === "ArrowDown" ? 1 : -1
      const next = list[current === -1 ? (step === 1 ? 0 : list.length - 1) : Math.min(Math.max(current + step, 0), list.length - 1)]
      if (!next) return
      this.highlighted.set(next.code)
      this.reveal(next.code)
    } else if (event.key === "Enter") {
      const target = list[current] ?? list[0]
      if (!target) return
      event.preventDefault()
      this.phone.pick(target.code)
    } else if (event.key === "Tab") this.phone.close()
  }
}

/**
 * A phone number with its country code: `<ww-phone-input name="phone" country="VN" [(value)]="number" />`. The value is the
 * national number as typed; a form gets the full number, dial code first.
 */
@Component({
  selector: "ww-phone-input",
  imports: [Icon, Logo, forwardRef(() => PhoneInputList), Portal, Rest],
  template: `
    <div data-slot="phone-input" [attr.data-size]="size()" [attr.data-disabled]="disabled() ? '' : null" [attr.data-read-only]="readonly() ? '' : null" [class]="classes()">
      <!-- A press on the box's padding focuses the phone input; the keyboard reaches the input itself. -->
      <div #group data-slot="phone-input-group" [attr.data-size]="size()" [class]="groupClasses()" (pointerdown)="press($event)">
        <button
          #trigger
          type="button"
          data-slot="phone-input-country"
          [attr.data-size]="size()"
          [attr.aria-expanded]="open()"
          [attr.aria-controls]="popupId"
          aria-haspopup="listbox"
          [attr.data-state]="open() ? 'open' : 'closed'"
          [disabled]="disabled()"
          [attr.aria-disabled]="readonly() || null"
          [attr.aria-label]="words().countrySelect + ', ' + selected().name + ' (' + selected().dialCode + ')'"
          [class]="triggerClasses()"
          (click)="toggle()"
          (keydown)="triggerKeydown($event)"
        >
          <ww-logo [country]="flag()" [size]="size() === 'xl' ? 'md' : 'sm'" />
          <span data-slot="phone-input-dial-code">{{ selected().dialCode }}</span>
          <span data-slot="phone-input-chevron" aria-hidden="true" class="inline-flex shrink-0 items-center text-icon-secondary"><svg [wwIcon]="IconChevronDown" [size]="size() === 'xl' ? 20 : 16"></svg></span>
        </button>
        <input
          #input
          data-slot="phone-input-input"
          [attr.data-size]="size()"
          type="tel"
          inputmode="tel"
          [attr.autocomplete]="autocomplete()"
          [attr.id]="id()"
          [attr.placeholder]="placeholder()"
          [attr.aria-label]="ariaLabel()"
          [attr.aria-labelledby]="ariaLabelledby()"
          [attr.aria-describedby]="ariaDescribedby()"
          [attr.aria-invalid]="showInvalid()"
          [value]="text()"
          [disabled]="disabled()"
          [readOnly]="readonly()"
          [required]="required()"
          [class]="inputClasses()"
          [wwRest]="rest"
          (input)="value.set(input.value)"
          (blur)="leave()"
        />
        @if (name()) {<input type="hidden" [attr.name]="name()" [value]="submitted()" [disabled]="disabled()" />}
      </div>
      <ww-phone-input-list *wwPortal />
    </div>
  `,
  providers: [{ provide: OVERLAY_ROOT, useExisting: forwardRef(() => PhoneInput) }],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PhoneInput extends FormPart {
  /** The national phone number, as typed: bind it with [(value)]. */
  readonly value = model("")
  /** ISO 3166-1 alpha-2 country code, uppercase or lowercase, such as "US" or "VN": bind it with [(country)]. */
  readonly country = model("US")
  /** Optional allowlist of ISO 3166-1 alpha-2 country codes to display. */
  readonly countries = input<readonly string[]>()
  readonly size = input<NonNullable<VariantProps<typeof phoneInputVariants>["size"]>>("md")
  readonly placeholder = input<string>()
  readonly readonly = input(false, { transform: booleanAttribute })
  /** Localized strings for the country trigger, search input and empty state. */
  readonly labels = input<PhoneInputLabels>()
  readonly autocomplete = input("tel-national")

  readonly open = signal(false)
  readonly listId = useId("phone-input-list")
  readonly popupId = useId("phone-input-popup")
  private readonly groupRef = viewChild.required<ElementRef<HTMLElement>>("group")
  private readonly triggerRef = viewChild.required<ElementRef<HTMLButtonElement>>("trigger")
  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>("input")
  readonly words = computed(() => ({ ...DEFAULT_LABELS, ...this.labels() }))
  readonly available = computed(() => normalizeCountryList(this.countries()))
  readonly selected = computed(() => resolveCountry(this.country() ?? "US", this.available()))
  protected readonly flag = computed(() => this.selected().code.toLowerCase() as FlagCode)
  // An app that clears its value may set it to undefined.
  protected readonly text = computed(() => this.value() ?? "")
  protected readonly submitted = computed(() => formatSubmittedPhone(this.selected().dialCode, this.text()))
  protected readonly classes = computed(() => cn("relative w-full min-w-0", this.class()))
  protected readonly groupClasses = computed(() => phoneInputVariants({ size: this.size() }))
  protected readonly triggerClasses = computed(() => phoneCountryTriggerVariants({ size: this.size() }))
  protected readonly inputClasses = computed(() => cn(phoneInputClassName, phoneInputPaddingClassNames[this.size()]))
  protected readonly IconChevronDown = IconChevronDown

  constructor() {
    super()
    const element = () => this.inputRef().nativeElement
    useAgentControl(() => fieldControl(element, { kind: "input" }))
    useFormReset(element, this.value, (initial) => this.value.set(initial))
    afterRenderEffect(() => {
      if (this.disabled() || this.readonly()) this.open.set(false)
    })
  }

  /** Moves focus to the number. */
  focus(options?: FocusOptions) {
    this.inputRef().nativeElement.focus(options)
  }

  group() {
    return this.groupRef().nativeElement
  }
  isTrigger(node: Node) {
    return this.triggerRef().nativeElement.contains(node)
  }
  close(focus = false) {
    this.open.set(false)
    if (focus) this.triggerRef().nativeElement.focus()
  }
  pick(code: PhoneCountryCode) {
    if (code !== this.selected().code) this.country.set(code)
    this.close()
    this.focus()
  }

  protected toggle() {
    if (!this.readonly()) this.open.update((open) => !open)
  }
  protected triggerKeydown(event: KeyboardEvent) {
    if (this.readonly() || event.key !== "ArrowDown" || this.open()) return
    event.preventDefault()
    this.open.set(true)
  }
  protected press(event: PointerEvent) {
    const field = this.inputRef().nativeElement
    const target = event.target as HTMLElement
    if (field.disabled || target === field || target.closest("button, a, select, textarea")) return
    event.preventDefault()
    field.focus()
  }
}
