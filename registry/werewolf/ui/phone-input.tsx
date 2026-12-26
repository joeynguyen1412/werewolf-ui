"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { cva, type VariantProps } from "class-variance-authority"
import { IconCheck, IconChevronDown, IconSearch } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { usePresence } from "@/registry/werewolf/lib/presence"
import { composeRefs, useAgentField } from "@/registry/werewolf/lib/agent-control"
import { useListNavigation } from "@/registry/werewolf/lib/behaviors"
import { useDismiss, usePopup } from "@/registry/werewolf/lib/behaviors-popup"
import { useControllableState } from "@/registry/werewolf/lib/behaviors-state"
import { type FlagCode } from "@/registry/werewolf/lib/flag-data"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldHasFocusClassName,
  fieldHasDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"
import { Logo } from "@/registry/werewolf/ui/logo"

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

// What a Dialog, a Sheet and an AlertDialog put on the page.
const DIALOG = '[role="dialog"], [role="alertdialog"]'

// Token bindings mirror components/phone-input.spec.json. The group draws the unified raised field box so focus,
// disabled and invalid states stay synchronized across the country trigger and phone input.
const phoneInputVariants = cva(
  [
    "flex w-full min-w-0 items-center",
    "rounded-element",
    fieldSurfaceClassName,
    "font-sans text-input text-text-primary",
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

const phoneCountryTriggerVariants = cva(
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

const phoneInputPaddingClassNames = {
  sm: "px-md",
  md: "px-md",
  lg: "px-md",
  xl: "px-lg",
} as const

const phoneInputClassName = [
  "h-full w-full min-w-0 flex-1 rounded-e-element bg-transparent",
  "font-sans text-input text-text-primary",
  "outline-hidden",
  "placeholder:text-text-secondary",
  "disabled:pointer-events-none disabled:text-text-disabled",
].join(" ")

const phoneCountryContentClassName = [
  "z-popover flex w-panel-popover max-w-[calc(100vw-2*var(--spacing-sm))] flex-col gap-xs",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xs font-sans text-text-primary shadow-med",
  "transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale data-[side=bottom]:origin-top data-[side=top]:origin-bottom",
].join(" ")

const phoneCountrySearchBoxClassName = [
  "flex h-element-md items-center gap-sm rounded-element px-md font-sans text-input text-text-primary",
  fieldSurfaceClassName,
  "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
  fieldHoverClassName,
  fieldHasFocusClassName,
].join(" ")

const phoneCountrySearchInputClassName = [
  "h-full w-full min-w-0 flex-1 bg-transparent p-0",
  "font-sans text-input text-text-primary",
  "outline-hidden placeholder:text-text-secondary",
].join(" ")

const phoneCountryListClassName = "min-h-0 flex-1 max-h-60 overflow-y-auto outline-hidden"

const phoneCountryItemClassName = [
  "flex h-element-md w-full cursor-default items-center gap-sm select-none",
  "rounded-item px-sm text-sm text-text-primary",
  "outline-hidden data-highlighted:overlay-hover",
].join(" ")

const phoneCountryIndicatorClassName = "flex shrink-0 items-center text-icon-primary"

const phoneCountryEmptyClassName = "px-sm py-sm text-sm text-text-secondary"

export type PhoneInputLabels = {
  /** Accessible name for the country selector button and listbox. Default "Country code". */
  countrySelect?: string
  /** Placeholder and accessible name for the country search field. Default "Search countries". */
  searchPlaceholder?: string
  /** Message shown when no country matches the search query. Default "No country found.". */
  emptyText?: string
}

const DEFAULT_LABELS: Required<PhoneInputLabels> = {
  countrySelect: "Country code",
  searchPlaceholder: "Search countries",
  emptyText: "No country found.",
}

type PhoneInputNativeProps = Omit<
  React.ComponentProps<"input">,
  "type" | "inputMode" | "size" | "value" | "defaultValue" | "onChange"
>

export type PhoneInputProps = PhoneInputNativeProps &
  VariantProps<typeof phoneInputVariants> & {
    /** Controlled national phone number string. */
    value?: string
    /** Initial national phone number string when uncontrolled. */
    defaultValue?: string
    onValueChange?: (value: string) => void
    /** Controlled ISO 3166-1 alpha-2 country code (uppercase or lowercase, e.g. "US", "VN"). */
    country?: PhoneCountryCode | (string & {})
    /** Initial country code when uncontrolled. Default "US". */
    defaultCountry?: PhoneCountryCode | (string & {})
    /** country is an uppercase ISO code. */
    onCountryChange?: (country: string) => void
    /** Optional allowlist of ISO 3166-1 alpha-2 country codes to display. */
    countries?: readonly (PhoneCountryCode | (string & {}))[]
    /** Marks the field invalid and sets aria-invalid on the phone input. */
    invalid?: boolean
    /** Localized strings for the country trigger, search input and empty state. */
    labels?: PhoneInputLabels
  }

function normalizeCountryList(allowlist?: readonly string[]): readonly PhoneCountry[] {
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

function resolveCountry(raw: string | undefined, available: readonly PhoneCountry[]): PhoneCountry {
  if (raw) {
    const normalized = raw.trim().toUpperCase()
    const match = available.find((item) => item.code === normalized)
    if (match) return match
  }
  return available.find((item) => item.code === "US") ?? available[0]
}

function formatSubmittedPhone(dialCode: string, nationalValue: string): string {
  const trimmed = nationalValue.trim()
  if (!trimmed) return ""
  if (trimmed.startsWith("+")) return trimmed.replace(/[^\d+]/g, "")
  const digits = trimmed.replace(/\D/g, "")
  return digits ? `${dialCode}${digits}` : `${dialCode}${trimmed}`
}

type PhonePopupPlacement = { x: number; y: number; side: "top" | "bottom"; maxHeight: number }

const POPUP_SIDE_OFFSET = 4
const POPUP_COLLISION_PADDING = 8

function placePhoneContent(anchor: DOMRect, width: number, height: number, rtl: boolean): PhonePopupPlacement {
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

function usePhonePopupPlacement(
  popupRef: React.RefObject<HTMLElement | null>,
  anchorRef: React.RefObject<HTMLElement | null>,
  active: boolean
) {
  const [placement, setPlacement] = React.useState<PhonePopupPlacement | null>(null)

  React.useLayoutEffect(() => {
    if (!active) {
      setPlacement(null)
      return
    }
    const update = () => {
      const popup = popupRef.current
      const anchor = anchorRef.current
      if (!popup || !anchor) return
      const rtl = getComputedStyle(anchor).direction === "rtl"
      const next = placePhoneContent(anchor.getBoundingClientRect(), popup.offsetWidth, popup.offsetHeight, rtl)
      setPlacement((current) =>
        current &&
        current.x === next.x &&
        current.y === next.y &&
        current.side === next.side &&
        current.maxHeight === next.maxHeight
          ? current
          : next
      )
    }
    update()
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    window.addEventListener("resize", schedule)
    window.addEventListener("scroll", schedule, true)
    const vv = window.visualViewport
    vv?.addEventListener("resize", schedule)
    vv?.addEventListener("scroll", schedule)
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : null
    if (popupRef.current) observer?.observe(popupRef.current)
    if (anchorRef.current) observer?.observe(anchorRef.current)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", schedule)
      window.removeEventListener("scroll", schedule, true)
      vv?.removeEventListener("resize", schedule)
      vv?.removeEventListener("scroll", schedule)
      observer?.disconnect()
    }
  }, [active, popupRef, anchorRef])

  return placement
}

// What a search is matched on: no letter case and no Latin accents, and đ as d. Marks of other scripts still count.
const fold = (text: string) => text.toLowerCase().normalize("NFD").replace(/(\p{sc=Latn})[\u0300-\u036f]+/gu, "$1").replace(/đ/g, "d").normalize()

function focusPhoneInput(event: React.PointerEvent<HTMLDivElement>) {
  const input = event.currentTarget.querySelector<HTMLInputElement>('[data-slot="phone-input-input"]')
  const target = event.target as HTMLElement
  if (!input || input.disabled || target === input || target.closest("button, a, select, textarea")) return
  event.preventDefault()
  input.focus()
}

function PhoneInput({
  className,
  size = "md",
  value: valueProp,
  defaultValue = "",
  onValueChange,
  country: countryProp,
  defaultCountry = "US",
  onCountryChange,
  countries: countriesProp,
  placeholder,
  disabled = false,
  readOnly = false,
  invalid = false,
  required = false,
  name,
  labels,
  autoComplete = "tel-national",
  "aria-invalid": ariaInvalid,
  ref,
  ...inputProps
}: PhoneInputProps) {
  const fieldSize = size ?? "md"
  const mergedLabels = { ...DEFAULT_LABELS, ...labels }
  const availableCountries = React.useMemo(() => normalizeCountryList(countriesProp), [countriesProp])

  const [currentValue, setCurrentValue] = useControllableState({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  })

  const [uncontrolledCountry, setUncontrolledCountry] = React.useState<PhoneCountryCode>(
    () => resolveCountry(defaultCountry, availableCountries).code
  )
  const selectedCountry = resolveCountry(countryProp ?? uncontrolledCountry, availableCountries)

  const inputRef = React.useRef<HTMLInputElement>(null)
  const groupRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const popupRef = React.useRef<HTMLDivElement>(null)
  const searchInputRef = React.useRef<HTMLInputElement>(null)
  const listboxId = React.useId()

  useAgentField(inputRef, { kind: "input" })

  const [query, setQuery] = React.useState("")
  const [highlighted, setHighlighted] = React.useState<string | null>(selectedCountry.code)

  // Handle dismiss directly so outside clicks do not steal focus back to the country trigger when clicking the phone input.
  const popup = usePopup({
    role: "listbox",
    dismiss: { escape: false, outside: false },
    restoreFocus: false,
  })

  useDismiss({
    enabled: popup.open,
    inside: [triggerRef, popupRef],
    onDismiss: (reason, event) => {
      // An input method's Escape ends its composition and nothing else.
      const key = event as KeyboardEvent
      if (key.isComposing || key.keyCode === 229) return
      popup.setOpen(false)
      if (reason === "escape") triggerRef.current?.focus()
    },
  })

  // A Dialog, Sheet or AlertDialog around the field hears Escape on the document before useDismiss does, and closes unless
  // the key is already taken. So inside one, the open list takes Escape one step earlier, on the window. It leaves the key
  // to a Dialog that opened over it, which holds the focus.
  React.useEffect(() => {
    const layer = popup.open && triggerRef.current?.closest(DIALOG)
    if (!layer) return
    const take = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return
      const around = (event.target as Element).closest?.(DIALOG)
      if (around && around !== layer) return
      event.preventDefault()
      // An input method's Escape ends its composition and nothing else.
      if (event.isComposing || event.keyCode === 229) return
      popup.setOpen(false)
      triggerRef.current?.focus()
    }
    window.addEventListener("keydown", take, true)
    return () => window.removeEventListener("keydown", take, true)
  }, [popup.open])

  const mounted = usePresence(popup.open, popupRef)

  // Inside a Dialog, Sheet or AlertDialog the list is drawn inside it, so the layer lets it take focus and presses. The
  // browser's top layer keeps it where it would be on the page: the layer's edges do not clip it. A browser without
  // that draws it on the page.
  const layer = mounted && typeof HTMLElement.prototype.showPopover === "function" ? triggerRef.current?.closest(DIALOG) : null
  React.useLayoutEffect(() => {
    if (layer) popupRef.current?.showPopover()
  }, [layer])

  const placement = usePhonePopupPlacement(popupRef, groupRef, mounted)

  const filteredCountries = React.useMemo(() => {
    const trimmed = fold(query.trim())
    if (!trimmed) return availableCountries
    const normalizedDial = trimmed.replace(/^\+/, "")
    return availableCountries.filter((item) => {
      const dialDigits = item.dialCode.slice(1)
      return (
        fold(item.name).includes(trimmed) ||
        item.code.toLowerCase().includes(trimmed) ||
        item.dialCode.includes(trimmed) ||
        (normalizedDial.length > 0 && dialDigits.includes(normalizedDial))
      )
    })
  }, [availableCountries, query])

  const idOf = React.useCallback((code: string) => `${listboxId}_${code}`, [listboxId])

  const navigation = useListNavigation({
    items: filteredCountries.map((item) => ({ value: item.code })),
    highlighted,
    onHighlight: (next) => {
      setHighlighted(next)
      document.getElementById(idOf(next))?.scrollIntoView({ block: "nearest" })
    },
    homeEnd: false,
    getId: idOf,
  })

  React.useEffect(() => {
    if (!popup.open) return
    setQuery("")
    setHighlighted(selectedCountry.code)
    searchInputRef.current?.focus()
  }, [popup.open, selectedCountry.code])

  const selectCountry = (code: PhoneCountryCode) => {
    if (countryProp === undefined) setUncontrolledCountry(code)
    if (code !== selectedCountry.code) onCountryChange?.(code)
    popup.setOpen(false)
    inputRef.current?.focus()
  }

  const isInvalid = invalid || ariaInvalid === true || ariaInvalid === "true"
  const submittedValue = formatSubmittedPhone(selectedCountry.dialCode, currentValue)
  const iconSize = fieldSize === "xl" ? 20 : 16

  const { ref: popupTriggerRef, ...triggerProps } = popup.getTriggerProps({
    onClick: (event) => {
      if (disabled || readOnly) event.preventDefault()
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (disabled || readOnly) return
      if (event.key === "ArrowDown" && !popup.open) {
        event.preventDefault()
        popup.setOpen(true)
      }
    },
  })

  const { ref: popupLayerRef, ...layerProps } = popup.getPopupProps({
    role: "presentation",
  })

  return (
    <div
      data-slot="phone-input"
      data-size={fieldSize}
      data-disabled={disabled ? "" : undefined}
      data-read-only={readOnly ? "" : undefined}
      className={cn("relative w-full min-w-0", className)}
    >
      <div
        ref={groupRef}
        data-slot="phone-input-group"
        data-size={fieldSize}
        className={phoneInputVariants({ size: fieldSize })}
        onPointerDown={focusPhoneInput}
      >
        <button
          {...triggerProps}
          ref={composeRefs(triggerRef, popupTriggerRef)}
          type="button"
          data-slot="phone-input-country"
          data-size={fieldSize}
          disabled={disabled}
          aria-disabled={readOnly || undefined}
          aria-label={`${mergedLabels.countrySelect}, ${selectedCountry.name} (${selectedCountry.dialCode})`}
          className={phoneCountryTriggerVariants({ size: fieldSize })}
        >
          <Logo country={selectedCountry.code.toLowerCase() as FlagCode} size={fieldSize === "xl" ? "md" : "sm"} />
          <span data-slot="phone-input-dial-code">{selectedCountry.dialCode}</span>
          <span data-slot="phone-input-chevron" aria-hidden="true" className="inline-flex shrink-0 items-center text-icon-secondary">
            <IconChevronDown size={iconSize} />
          </span>
        </button>
        <input
          {...inputProps}
          ref={composeRefs(inputRef, ref)}
          data-slot="phone-input-input"
          data-size={fieldSize}
          type="tel"
          inputMode="tel"
          autoComplete={autoComplete}
          value={currentValue}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          aria-invalid={isInvalid || undefined}
          className={cn(phoneInputClassName, phoneInputPaddingClassNames[fieldSize])}
          onChange={(event) => setCurrentValue(event.currentTarget.value)}
        />
        {name && <input type="hidden" name={name} value={submittedValue} disabled={disabled} />}
      </div>
      {mounted && typeof document !== "undefined" && createPortal(
        <div
          {...layerProps}
          ref={composeRefs(popupRef, popupLayerRef)}
          data-slot="phone-input-content"
          data-side={placement?.side ?? "bottom"}
          className={phoneCountryContentClassName}
          popover={layer ? "manual" : undefined}
          style={{
            // Undoes what the browser gives a popover.
            ...(layer && { margin: 0, right: "auto", bottom: "auto", overflow: "visible" }),
            position: "fixed",
            left: placement?.x ?? 0,
            top: placement?.y ?? 0,
            maxHeight: placement?.maxHeight,
          }}
        >
          <div data-slot="phone-input-search" className={phoneCountrySearchBoxClassName}>
            <IconSearch size={16} aria-hidden="true" className="shrink-0 text-icon-secondary" />
            <input
              ref={searchInputRef}
              type="text"
              role="combobox"
              data-slot="phone-input-search-input"
              aria-autocomplete="list"
              aria-expanded={popup.open}
              aria-controls={listboxId}
              aria-activedescendant={navigation.activeDescendant}
              aria-label={mergedLabels.searchPlaceholder}
              placeholder={mergedLabels.searchPlaceholder}
              value={query}
              className={phoneCountrySearchInputClassName}
              onChange={(event) => {
                const next = event.currentTarget.value
                setQuery(next)
                const trimmed = fold(next.trim())
                if (!trimmed) {
                  setHighlighted(selectedCountry.code)
                  return
                }
                const normalizedDial = trimmed.replace(/^\+/, "")
                const first = availableCountries.find((item) => {
                  const dialDigits = item.dialCode.slice(1)
                  return (
                    fold(item.name).includes(trimmed) ||
                    item.code.toLowerCase().includes(trimmed) ||
                    item.dialCode.includes(trimmed) ||
                    (normalizedDial.length > 0 && dialDigits.includes(normalizedDial))
                  )
                })
                setHighlighted(first?.code ?? null)
              }}
              onKeyDown={(event) => {
                if (navigation.onKeyDown(event)) return
                if (event.key === "Enter") {
                  const target =
                    filteredCountries.find((item) => item.code === highlighted) ?? filteredCountries[0]
                  if (target) {
                    event.preventDefault()
                    selectCountry(target.code)
                  }
                } else if (event.key === "Tab") {
                  popup.setOpen(false)
                }
              }}
            />
          </div>
          <ul
            id={listboxId}
            role="listbox"
            aria-label={mergedLabels.countrySelect}
            className={phoneCountryListClassName}
          >
            {filteredCountries.map((item) => {
              const isSelected = item.code === selectedCountry.code
              return (
                <li
                  key={item.code}
                  {...navigation.getOptionProps(item.code, { selected: isSelected })}
                  role="option"
                  data-slot="phone-input-option"
                  className={phoneCountryItemClassName}
                  // Keep focus in the search input while clicking an option so dismiss does not fire before selection.
                  onMouseDown={(event) => event.preventDefault()}
                  onPointerMove={() => setHighlighted(item.code)}
                  onClick={() => selectCountry(item.code)}
                >
                  <Logo country={item.code.toLowerCase() as FlagCode} size="sm" />
                  <span className="min-w-0 flex-1 truncate">{item.name}</span>
                  <span className="shrink-0 text-text-secondary tabular-nums">{item.dialCode}</span>
                  {isSelected && (
                    <span data-slot="phone-input-indicator" className={phoneCountryIndicatorClassName}>
                      <IconCheck size={16} aria-hidden="true" />
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
          {filteredCountries.length === 0 && (
            <p data-slot="phone-input-empty" role="status" className={phoneCountryEmptyClassName}>
              {mergedLabels.emptyText}
            </p>
          )}
        </div>,
        layer ?? document.body
      )}
    </div>
  )
}

export {
  PhoneInput,
  phoneCountryContentClassName,
  phoneCountryEmptyClassName,
  phoneCountryIndicatorClassName,
  phoneCountryItemClassName,
  phoneCountryListClassName,
  phoneCountrySearchBoxClassName,
  phoneCountrySearchInputClassName,
  phoneCountryTriggerVariants,
  phoneInputClassName,
  phoneInputPaddingClassNames,
  phoneInputVariants,
}
