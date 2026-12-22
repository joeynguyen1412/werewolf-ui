import type { ClassValue, HTMLAttributes } from "svelte/elements"
import { cva } from "class-variance-authority"

import { FLAGS, type FlagCode } from "@/registry/werewolf/lib/flag-data"
import { BRAND_LOGOS, type BrandName } from "@/registry/werewolf/lib/logo-data"

export { default as Logo } from "./Logo.svelte"

// Token bindings mirror components/logo.spec.json. The mark of another product (an AI agent, a social network, a
// developer tool) or the flag of a country, at the same 16, 20, 24 and 32px as an icon. A brand mark is one outline in
// the brand's own color, or in the icon color with colored={false}. Nine brands (the Google products, Instagram, Zalo, Cline)
// have a full-color mark with its own gradients; colored={false} draws their one-color outline instead. The werewolf mark (the default) and a flag are always
// in their own colors. Every flag has one format and one shape: a 4:3 rectangle with the same hairline border and corner.
export const logoCva = cva("shrink-0 select-none", {
  variants: {
    size: { sm: "", md: "", lg: "", xl: "" },
    kind: {
      brand: "inline-block text-icon-primary",
      flag: "inline-flex aspect-[4/3] overflow-hidden rounded-inner border border-border",
    },
  },
  compoundVariants: [
    { kind: "brand", size: "sm", className: "size-4" },
    { kind: "brand", size: "md", className: "size-5" },
    { kind: "brand", size: "lg", className: "size-6" },
    { kind: "brand", size: "xl", className: "size-8" },
    { kind: "flag", size: "sm", className: "w-4" },
    { kind: "flag", size: "md", className: "w-5" },
    { kind: "flag", size: "lg", className: "w-6" },
    { kind: "flag", size: "xl", className: "w-8" },
  ],
  defaultVariants: { size: "md" },
})

export const logoNames = Object.keys(BRAND_LOGOS) as BrandName[]
export const logoCountries = Object.keys(FLAGS) as FlagCode[]

// A flag or a full-color brand mark has its own ids (clip paths, gradients, masks). Prefix every id and every reference
// to it with a per-instance id, so the same mark twice on a page never points at the other copy's defs. Hex colors
// are left alone: only names declared by an id in the same markup are rewritten.
export function scopeIds(markup: string, scope: string) {
  const ids = new Set(Array.from(markup.matchAll(/\sid="([^"]+)"/g), (m) => m[1]))
  if (ids.size === 0) return markup
  return markup.replace(/(\sid="|#)([\w.:\x2d]+)/g, (match: string, lead: string, id: string) =>
    ids.has(id) ? lead + scope + "_" + id : match,
  )
}

export type LogoSize = "sm" | "md" | "lg" | "xl"

export type LogoProps = Omit<HTMLAttributes<HTMLSpanElement>, "class" | "children"> & {
  /** The size, the same steps as an icon: 16, 20, 24 and 32px wide. */
  size?: LogoSize
  /** Names the mark for screen readers, such as "GitHub". Without it the mark is hidden from them, for when the name is written next to it. */
  label?: string
  /** The product, such as github or claude. Default: werewolf, the Werewolf mark. Leave it out when you pass country. */
  name?: BrandName
  /** The country, as its lowercase ISO 3166-1 code, such as vn or us. Use name or country, not both. */
  country?: FlagCode
  /** Show the brand's own color. Brands that are black stay in the icon color. Default: true. */
  colored?: boolean
  class?: ClassValue
}
