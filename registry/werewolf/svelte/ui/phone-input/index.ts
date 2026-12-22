import type { ClassValue, HTMLInputAttributes } from "svelte/elements"
import { cva, type VariantProps } from "class-variance-authority"

import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldHasFocusClassName,
  fieldHasDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"

import type { LogoProps } from "@/registry/werewolf/svelte/ui/logo"

export { default as PhoneInput } from "./PhoneInput.svelte"

export type FlagCode = NonNullable<LogoProps["country"]>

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

export type PhoneInputProps = Omit<HTMLInputAttributes, "value" | "size" | "type" | "class" | "readonly" | "children"> & {
  size?: NonNullable<VariantProps<typeof phoneInputVariants>["size"]>
  /** The national phone number string: bind it with bind:value, or pass it with onValueChange. */
  value?: string
  /** Initial national phone number string when uncontrolled. */
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** ISO 3166-1 alpha-2 country code (uppercase or lowercase, e.g. "US", "VN"): bind it with bind:country. */
  country?: string
  /** Initial country code when uncontrolled. Default "US". */
  defaultCountry?: string
  /** country is an uppercase ISO code. */
  onCountryChange?: (country: string) => void
  /** Optional allowlist of ISO 3166-1 alpha-2 country codes to display. */
  countries?: readonly string[]
  placeholder?: string
  disabled?: boolean
  readOnly?: boolean
  /** Marks the field invalid and sets aria-invalid on the phone input. */
  invalid?: boolean
  required?: boolean
  /** Submits the full number, dial code first, under this name. */
  name?: string
  /** Localized strings for the country trigger, search input and empty state. */
  labels?: PhoneInputLabels
  autocomplete?: HTMLInputAttributes["autocomplete"]
  class?: ClassValue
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

export type PhonePopupPlacement = { x: number; y: number; side: "top" | "bottom"; maxHeight: number }

const POPUP_SIDE_OFFSET = 4
const POPUP_COLLISION_PADDING = 8

export function placePhoneContent(anchor: DOMRect, width: number, height: number, rtl: boolean): PhonePopupPlacement {
  const vv = window.visualViewport
  const vpLeft = vv?.offsetLeft ?? 0
  const vpTop = vv?.offsetTop ?? 0
  const vpWidth = vv?.width ?? window.innerWidth
  const vpHeight = vv?.height ?? window.innerHeight
  const roomBottom = vpTop + vpHeight - anchor.bottom - POPUP_SIDE_OFFSET - POPUP_COLLISION_PADDING
  const roomTop = anchor.top - vpTop - POPUP_SIDE_OFFSET - POPUP_COLLISION_PADDING
  const side: "top" | "bottom" = roomBottom < height && roomTop > roomBottom ? "top" : "bottom"
  const available = Math.floor(side === "bottom" ? roomBottom : roomTop)
  const maxHeight = Math.max(120, Math.min(available, Math.floor(vpHeight - 2 * POPUP_COLLISION_PADDING)))
  const effectiveHeight = Math.min(height, maxHeight)
  const rawX = rtl ? anchor.right - width : anchor.left
  const rawY = side === "bottom" ? anchor.bottom + POPUP_SIDE_OFFSET : anchor.top - POPUP_SIDE_OFFSET - effectiveHeight
  const x = Math.max(vpLeft + POPUP_COLLISION_PADDING, Math.min(rawX, vpLeft + vpWidth - POPUP_COLLISION_PADDING - width))
  const y = Math.max(vpTop + POPUP_COLLISION_PADDING, Math.min(rawY, vpTop + vpHeight - POPUP_COLLISION_PADDING - effectiveHeight))
  return { x, y, side, maxHeight }
}

