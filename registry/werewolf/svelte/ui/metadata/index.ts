import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"
import { cva } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as Metadata } from "./Metadata.svelte"
export { default as MetadataItem } from "./MetadataItem.svelte"

// Token bindings mirror components/metadata.spec.json. Read-only label and value pairs in a description list: each
// item is a div around a dt (the label) and a dd (the value, which takes text or any component).
export type MetadataOrientation = "horizontal" | "vertical"

// Labels share the first column, as wide as the longest one but never more than 40% of the list, so the values line up.
export const twoColumns = "grid-cols-[fit-content(40%)_minmax(0,1fr)]"

export const metadataCva = cva("min-w-0", {
  variants: {
    orientation: {
      horizontal: `grid ${twoColumns} gap-x-lg gap-y-xs`,
      // One column, so className="grid-cols-3" lays the items in a row.
      vertical: "grid gap-lg",
    },
  },
  defaultVariants: {
    orientation: "horizontal",
  },
})

// An item lays out by its own orientation and by the list's: a horizontal item in a horizontal list is a row on the
// list's two columns (subgrid), so every value starts at the same x. items-start keeps a label on the first line of a
// value that wraps.
export const metadataItemCva = cva("min-w-0", {
  variants: {
    orientation: {
      horizontal: "items-start",
      vertical: "flex flex-col gap-xs",
    },
    list: {
      horizontal: "col-span-full",
      vertical: "",
    },
  },
  compoundVariants: [
    { orientation: "horizontal", list: "horizontal", class: "grid grid-cols-subgrid" },
    { orientation: "horizontal", list: "vertical", class: `grid ${twoColumns} gap-x-lg` },
  ],
  defaultVariants: {
    orientation: "horizontal",
    list: "horizontal",
  },
})

// In a row, the label and the value are at least one sm control tall with their content centered, so a line of text,
// a Badge and a 28px button all sit level with the label.
export const metadataLabelCva = cva("flex font-sans text-sm text-text-secondary [&_svg]:text-icon-secondary", {
  variants: {
    orientation: {
      horizontal: "min-h-(--size-element-sm) items-center",
      vertical: "",
    },
  },
  defaultVariants: {
    orientation: "horizontal",
  },
})

// The icon and the words in one box, so the icon stays on the first line when a long label wraps (DESIGN.md 15, rule 8).
export const metadataLabelContentClassName = "flex min-w-0 items-start gap-xs"
export const metadataIconClassName = "flex h-lh shrink-0 items-center"

// A row that wraps, so an Avatar and a name, or a few Badges, line up with a gap. Long words such as IDs and URLs break.
export const metadataValueCva = cva("flex min-w-0 flex-wrap items-center gap-sm font-sans text-sm text-text-primary wrap-anywhere", {
  variants: {
    orientation: {
      horizontal: "min-h-(--size-element-sm)",
      vertical: "",
    },
  },
  defaultVariants: {
    orientation: "horizontal",
  },
})

export const metadataVariants = (...args: Parameters<typeof metadataCva>) => cn(metadataCva(...args))
export const metadataItemVariants = (...args: Parameters<typeof metadataItemCva>) => cn(metadataItemCva(...args))
export const metadataLabelVariants = (...args: Parameters<typeof metadataLabelCva>) => cn(metadataLabelCva(...args))
export const metadataValueVariants = (...args: Parameters<typeof metadataValueCva>) => cn(metadataValueCva(...args))

/** Context key: a getter for the list's orientation, read by each MetadataItem. */
export const metadataOrientationKey = Symbol("metadata-orientation")

export interface MetadataProps extends Omit<HTMLAttributes<HTMLDListElement>, "class" | "children"> {
  orientation?: MetadataOrientation
  class?: ClassValue
  children?: Snippet
}

export interface MetadataItemProps extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "children"> {
  /** The name of the value: Status, Owner, Created. A snippet takes richer content. */
  label?: string | Snippet
  /** Overrides the list's orientation for this item, such as a long description under horizontal rows. */
  orientation?: MetadataOrientation
  class?: ClassValue
  /** The value: text, or any components (Badge, Avatar and a name, a link, a small Button). */
  children?: Snippet
  /** A decorative Tabler icon before the label, size={16}. */
  leadingIcon?: Snippet
}
