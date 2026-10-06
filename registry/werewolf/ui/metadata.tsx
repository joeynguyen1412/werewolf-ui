"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/metadata.spec.json. Read-only label and value pairs in a description list: each
// item is a div around a dt (the label) and a dd (the value, which takes text or any component).
type Orientation = "horizontal" | "vertical"

// Labels share the first column, as wide as the longest one but never more than 40% of the list, so the values line up.
const twoColumns = "grid-cols-[fit-content(40%)_minmax(0,1fr)]"

const metadataCva = cva("min-w-0", {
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
const metadataItemCva = cva("min-w-0", {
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
const metadataLabelCva = cva("flex font-sans text-sm text-text-secondary [&_svg]:text-icon-secondary", {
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
const metadataLabelContentClassName = "flex min-w-0 items-start gap-xs"
const metadataIconClassName = "flex h-lh shrink-0 items-center"

// A row that wraps, so an Avatar and a name, or a few Badges, line up with a gap. Long words such as IDs and URLs break.
const metadataValueCva = cva("flex min-w-0 flex-wrap items-center gap-sm font-sans text-md text-text-primary wrap-anywhere", {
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

const metadataVariants = (...args: Parameters<typeof metadataCva>) => cn(metadataCva(...args))
const metadataItemVariants = (...args: Parameters<typeof metadataItemCva>) => cn(metadataItemCva(...args))
const metadataLabelVariants = (...args: Parameters<typeof metadataLabelCva>) => cn(metadataLabelCva(...args))
const metadataValueVariants = (...args: Parameters<typeof metadataValueCva>) => cn(metadataValueCva(...args))

const MetadataContext = React.createContext<{ orientation: Orientation } | null>(null)

type MetadataProps = React.ComponentProps<"dl"> & VariantProps<typeof metadataCva>

function Metadata({ className, orientation, ...props }: MetadataProps) {
  const value = React.useMemo(() => ({ orientation: orientation ?? "horizontal" }), [orientation])
  return (
    <MetadataContext.Provider value={value}>
      <dl
        data-slot="metadata"
        data-orientation={value.orientation}
        className={cn(metadataVariants({ orientation: value.orientation }), className)}
        {...props}
      />
    </MetadataContext.Provider>
  )
}

type MetadataItemProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The name of the value: Status, Owner, Created. */
  label: React.ReactNode
  /** Decorative Phosphor icon before the label, size={16} weight="regular". Hidden from screen readers. */
  leadingIcon?: React.ReactNode
  /** Overrides the list's orientation for this item, such as a long description under horizontal rows. */
  orientation?: Orientation
  /** The value: text, or any components (Badge, Avatar and a name, a link, a small Button). */
  children: React.ReactNode
}

function MetadataItem({ className, label, leadingIcon, orientation: orientationProp, children, ...props }: MetadataItemProps) {
  const list = React.useContext(MetadataContext)
  // A dt and a dd are only valid inside a dl.
  if (!list) throw new Error("MetadataItem must be inside a Metadata")
  const orientation = orientationProp ?? list.orientation
  return (
    <div
      data-slot="metadata-item"
      data-orientation={orientation}
      className={cn(metadataItemVariants({ orientation, list: list.orientation }), className)}
      {...props}
    >
      <dt data-slot="metadata-label" className={metadataLabelVariants({ orientation })}>
        <span data-slot="metadata-label-content" className={metadataLabelContentClassName}>
          {leadingIcon && (
            <span data-slot="metadata-icon" aria-hidden="true" className={metadataIconClassName}>
              {leadingIcon}
            </span>
          )}
          {label}
        </span>
      </dt>
      <dd data-slot="metadata-value" className={metadataValueVariants({ orientation })}>
        {children}
      </dd>
    </div>
  )
}

export {
  Metadata,
  MetadataItem,
  metadataVariants,
  metadataItemVariants,
  metadataLabelVariants,
  metadataLabelContentClassName,
  metadataIconClassName,
  metadataValueVariants,
  type MetadataProps,
  type MetadataItemProps,
}
