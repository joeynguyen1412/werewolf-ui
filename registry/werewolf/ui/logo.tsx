import * as React from "react";
import { cva } from "class-variance-authority";

import { cn } from "@/registry/werewolf/lib/utils";
import { FLAGS, type FlagCode } from "@/registry/werewolf/lib/flag-data";
import { BRAND_LOGOS, type BrandName } from "@/registry/werewolf/lib/logo-data";

// Token bindings mirror components/logo.spec.json. The mark of another product (an AI agent, a social network, a
// developer tool) or the flag of a country, at the same 16, 20, 24 and 32px as an icon. A brand mark is one outline in
// the brand's own color, or in the icon color with colored={false}. A flag is always in its own colors.
const logoCva = cva("shrink-0 select-none", {
  variants: {
    size: { sm: "", md: "", lg: "", xl: "" },
    kind: {
      brand: "inline-block text-icon-primary",
      flag: "inline-flex overflow-hidden border border-border",
    },
    shape: {
      rectangle: "aspect-[4/3] rounded-inner",
      square: "aspect-square rounded-inner",
      circle: "aspect-square rounded-full",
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
  defaultVariants: { size: "md", shape: "rectangle" },
});

type LogoSize = "sm" | "md" | "lg" | "xl";
type LogoShape = "rectangle" | "square" | "circle";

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
  /** The product, such as github or claude. */
  name: BrandName;
  country?: never;
  /** Show the brand's own color. Brands that are black stay in the icon color. Default: the icon color. */
  colored?: boolean;
  shape?: never;
};

type FlagLogoProps = LogoBaseProps & {
  /** The country, as its lowercase ISO 3166-1 code, such as vn or us. */
  country: FlagCode;
  name?: never;
  colored?: never;
  /** rectangle keeps the 4:3 flag; square and circle crop it to its middle. */
  shape?: LogoShape;
};

type LogoProps = BrandLogoProps | FlagLogoProps;

const logoNames = Object.keys(BRAND_LOGOS) as BrandName[];
const logoCountries = Object.keys(FLAGS) as FlagCode[];

function Logo(props: LogoProps) {
  const { size = "md", label, className } = props;

  if (props.country !== undefined) {
    const {
      country,
      shape = "rectangle",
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
        data-shape={shape}
        role={label ? "img" : undefined}
        aria-label={label || undefined}
        aria-hidden={label ? undefined : true}
        {...spanProps}
        className={cn(logoCva({ kind: "flag", size, shape }), className)}
      >
        <svg
          viewBox={shape === "rectangle" ? "0 0 640 480" : "80 0 480 480"}
          preserveAspectRatio="xMidYMid slice"
          className="size-full"
          aria-hidden="true"
          focusable="false"
          dangerouslySetInnerHTML={{ __html: markup }}
        />
      </span>
    );
  }

  const {
    name,
    colored = true,
    country: _country,
    shape: _shape,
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
    </span>
  );
}

export { Logo, logoCountries, logoNames };
export type { LogoProps, LogoSize, LogoShape };
