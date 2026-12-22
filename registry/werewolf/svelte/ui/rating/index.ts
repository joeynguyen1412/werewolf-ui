import type { ClassValue, HTMLAttributes } from "svelte/elements"

export { default as Rating } from "./Rating.svelte"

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

export type RatingProps = {
  /** The score: bind it with bind:value, or pass it with onValueChange. 0 is no rating. */
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  /** Stars, a whole number from 1 to 10. Default 5. */
  max?: number
  size?: "sm" | "md" | "lg"
  /** Shows a score: an image named by valueText, with nothing to pick. */
  readOnly?: boolean
  disabled?: boolean
  name?: string
  required?: boolean
  /** The name of each choice. Default "{value} of {max} stars", in Vietnamese for a vi locale. */
  itemLabel?: (value: number, max: number) => string
  /** The read-only name. Default "Rated {value} of {max} stars", or "No rating yet" at 0. */
  valueText?: (value: number, max: number) => string
  allowHalf?: boolean
  /** The language of the default labels. Default: the page's lang. */
  locale?: string
  dir?: "ltr" | "rtl"
  /** Names the group of stars, unless it is read only. Or aria-labelledby. */
  "aria-label"?: string
  "aria-labelledby"?: string
  class?: ClassValue
} & Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "dir" | "aria-label" | "aria-labelledby">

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
