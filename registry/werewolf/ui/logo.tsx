import * as React from "react";
import { cva } from "class-variance-authority";

import { cn } from "@/registry/werewolf/lib/utils";
import { FLAGS, type FlagCode } from "@/registry/werewolf/lib/flag-data";
import { BRAND_LOGOS, type BrandName } from "@/registry/werewolf/lib/logo-data";

// Token bindings mirror components/logo.spec.json. The mark of another product (an AI agent, a social network, a
// developer tool) or the flag of a country, at the same 16, 20, 24 and 32px as an icon. A brand mark is one outline in
// the brand's own color, or in the icon color with colored={false}. The werewolf mark (the default) and a flag are always
// in their own colors. Every flag has one format and one shape: a 4:3 rectangle with the same hairline border and corner.
const logoCva = cva("shrink-0 select-none", {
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
});

type LogoSize = "sm" | "md" | "lg" | "xl";

type LogoBaseProps = Omit<
  React.ComponentPropsWithoutRef<"span">,
  "children" | "color"
> & {
  /** The size, the same steps as an icon: 16, 20, 24 and 32px wide. */
  size?: LogoSize;
  /** Names the mark for screen readers, such as "GitHub". Without it the mark is hidden from them, for when the name is written next to it. */
  label?: string;
};

type BrandLogoProps = LogoBaseProps & {
  /** The product, such as github or claude. Default: werewolf, the Werewolf mark. */
  name?: BrandName;
  country?: never;
  /** Show the brand's own color. Brands that are black stay in the icon color. Default: the icon color. */
  colored?: boolean;
};

type FlagLogoProps = LogoBaseProps & {
  /** The country, as its lowercase ISO 3166-1 code, such as vn or us. */
  country: FlagCode;
  name?: never;
  colored?: never;
};

type LogoProps = BrandLogoProps | FlagLogoProps;

const logoNames = Object.keys(BRAND_LOGOS) as BrandName[];
const logoCountries = Object.keys(FLAGS) as FlagCode[];

// Flag ids (clip paths, markers, gradients) start with the country code. Prefix them with a per-instance id, so the
// same flag twice on a page never points at the other copy's defs.
function scopeFlagIds(markup: string, country: string, scope: string) {
  return markup.replace(new RegExp("(id=\\x22|#)(" + country + "\\x2d)", "g"), "$1" + scope + "_$2");
}

function Logo(props: LogoProps) {
  const { size = "md", label, className } = props;
  const scope = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");

  if (props.country !== undefined) {
    const {
      country,
      name: _name,
      colored: _colored,
      size: _size,
      label: _label,
      className: _className,
      ...spanProps
    } = props;
    const markup = FLAGS[country];
    if (!markup) return null;
    return (
      <span
        data-slot="logo"
        data-kind="flag"
        data-country={country}
        data-size={size}
        role={label ? "img" : undefined}
        aria-label={label || undefined}
        aria-hidden={label ? undefined : true}
        {...spanProps}
        className={cn(logoCva({ kind: "flag", size }), className)}
      >
        <svg
          viewBox="0 0 640 480"
          className="size-full"
          aria-hidden="true"
          focusable="false"
          dangerouslySetInnerHTML={{ __html: scopeFlagIds(markup, country, scope) }}
        />
      </span>
    );
  }

  const {
    name = "werewolf",
    colored = true,
    country: _country,
    size: _size,
    label: _label,
    className: _className,
    ...spanProps
  } = props;
  const brand = BRAND_LOGOS[name];
  if (!brand) return null;
  return (
    <span
      data-slot="logo"
      data-kind="brand"
      data-name={name}
      data-size={size}
      data-colored={colored && brand.hex ? "" : undefined}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      {...spanProps}
      className={cn(logoCva({ kind: "brand", size }), className)}
    >
      {"svg" in brand ? (
        <svg
          viewBox={brand.viewBox}
          className="size-full"
          aria-hidden="true"
          focusable="false"
          dangerouslySetInnerHTML={{ __html: brand.svg }}
        />
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className="size-full"
          style={colored && brand.hex ? { color: brand.hex } : undefined}
          aria-hidden="true"
          focusable="false"
        >
          <path d={brand.path} />
        </svg>
      )}
    </span>
  );
}

export { Logo, logoCountries, logoNames };
export type { LogoProps, LogoSize };
