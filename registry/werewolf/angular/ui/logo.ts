import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input } from "@angular/core"
import { DomSanitizer } from "@angular/platform-browser"
import { cva } from "class-variance-authority"

import { useId } from "@/registry/werewolf/angular/lib/id"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { FLAGS, type FlagCode } from "@/registry/werewolf/lib/flag-data"
import { BRAND_LOGOS, type BrandName } from "@/registry/werewolf/lib/logo-data"
import { cn } from "@/registry/werewolf/lib/utils"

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

/** `<ww-logo name="github" label="GitHub" />`, or `<ww-logo country="vn" label="Vietnam" />` for a flag. */
@Component({
  selector: "ww-logo",
  imports: [Rest],
  template: `
    @if (mark(); as mark) {
      <span
        data-slot="logo"
        [attr.data-kind]="mark.kind"
        [attr.data-country]="mark.kind === 'flag' ? country() : null"
        [attr.data-name]="mark.kind === 'brand' ? name() : null"
        [attr.data-size]="size()"
        [attr.data-colored]="mark.colored ? '' : null"
        [attr.role]="label() ? 'img' : null"
        [attr.aria-label]="label() || null"
        [attr.aria-hidden]="label() ? null : true"
        [class]="classes()"
        [wwRest]="rest"
        [innerHTML]="mark.html"
      ></span>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Logo extends Part {
  /** The size, the same steps as an icon: 16, 20, 24 and 32px wide. */
  readonly size = input<LogoSize>("md")
  /** Names the mark for screen readers, such as "GitHub". Without it the mark is hidden from them, for when the name is written next to it. */
  readonly label = input<string>()
  /** The product, such as github or claude. Default: werewolf, the Werewolf mark. Leave it out when you pass country. */
  readonly name = input<BrandName>("werewolf")
  /** The country, as its lowercase ISO 3166-1 code, such as vn or us. Use name or country, not both. */
  readonly country = input<FlagCode>()
  /** Show the brand's own color. Brands that are black stay in the icon color. Default: true. */
  readonly colored = input(true, { transform: booleanAttribute })

  private readonly sanitizer = inject(DomSanitizer)
  // Ids inside a full-color mark are scoped to this copy, so two copies never share a gradient.
  private readonly scope = useId("logo")
  protected readonly mark = computed(() => {
    const country = this.country()
    if (country !== undefined) return country in FLAGS ? this.drawn("flag", "0 0 640 480", scopeIds(FLAGS[country], this.scope)) : null
    const brand = BRAND_LOGOS[this.name()]
    if (!brand) return null
    const color = "color" in brand ? brand.color : undefined
    const colored = this.colored() && Boolean(brand.hex || color)
    if ("svg" in brand) return this.drawn("brand", brand.viewBox, brand.svg, colored)
    if (this.colored() && color) return this.drawn("brand", color.viewBox, scopeIds(color.svg, this.scope), colored)
    const style = this.colored() && brand.hex ? ` style="color: ${brand.hex}"` : ""
    return this.drawn("brand", "0 0 24 24", `<path d="${brand.path}"></path>`, colored, ` fill="currentColor"${style}`)
  })
  protected readonly classes = computed(() => cn(logoCva({ kind: this.mark()?.kind, size: this.size() }), this.class()))

  // The marks ship with the component, so their markup is safe to draw as it is. The whole <svg> goes in as one string:
  // a server can't fill an <svg> that is already there.
  private drawn(kind: "flag" | "brand", viewBox: string, svg: string, colored = false, attributes = "") {
    return { kind, colored, html: this.sanitizer.bypassSecurityTrustHtml(`<svg viewBox="${viewBox}" class="size-full" aria-hidden="true" focusable="false"${attributes}>${svg}</svg>`) }
  }
}
