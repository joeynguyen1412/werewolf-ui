import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, Directive, TemplateRef, computed, contentChild, inject, input } from "@angular/core"
import { cva } from "class-variance-authority"

import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { StyledPart } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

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

/** `<dl wwMetadata><div wwMetadataItem label="Owner">Linh</div></dl>` */
@Directive({ selector: "dl[wwMetadata]", host: { "data-slot": "metadata", "[attr.data-orientation]": "orientation()" } })
export class Metadata extends StyledPart {
  /** Overrides the list's orientation for this item, such as a long description under horizontal rows. */
  readonly orientation = input<MetadataOrientation>("horizontal")
  protected readonly base = () => metadataVariants({ orientation: this.orientation() })
}

/** One label and its value, inside a Metadata: a dt and a dd are only valid inside a dl. */
@Component({
  selector: "div[wwMetadataItem]",
  imports: [NgTemplateOutlet],
  template: `
    @let name = labelTemplate() ?? label();
    <dt data-slot="metadata-label" [class]="labelClasses()">
      <span data-slot="metadata-label-content" [class]="labelContentClasses">
        @if (leadingIcon(); as icon) {<span data-slot="metadata-icon" aria-hidden="true" [class]="iconClasses"><ng-container [ngTemplateOutlet]="icon" /></span>}
        @if (isTemplate(name)) {<ng-container [ngTemplateOutlet]="name" />} @else {{{ name }}}
      </span>
    </dt>
    <dd data-slot="metadata-value" [class]="valueClasses()"><ng-content /></dd>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-slot": "metadata-item", "[attr.data-orientation]": "layout()" },
})
export class MetadataItem extends StyledPart {
  /** The name of the value: Status, Owner, Created. An <ng-template #label> takes richer content. */
  readonly label = input<Content>()
  /** Overrides the list's orientation for this item, such as a long description under horizontal rows. */
  readonly orientation = input<MetadataOrientation>()
  /** The name of the value: Status, Owner, Created. An <ng-template #label> takes richer content. */
  readonly labelTemplate = contentChild("label", { read: TemplateRef, descendants: false })
  /** A decorative Tabler icon before the label, size={16}. */
  readonly leadingIcon = contentChild("leadingIcon", { read: TemplateRef, descendants: false })

  private readonly list = inject(Metadata)
  protected readonly layout = computed(() => this.orientation() ?? this.list.orientation())
  protected readonly base = () => metadataItemVariants({ orientation: this.layout(), list: this.list.orientation() })
  protected readonly labelClasses = computed(() => metadataLabelVariants({ orientation: this.layout() }))
  protected readonly valueClasses = computed(() => metadataValueVariants({ orientation: this.layout() }))
  protected readonly labelContentClasses = metadataLabelContentClassName
  protected readonly iconClasses = metadataIconClassName
  protected readonly isTemplate = isTemplate
}
