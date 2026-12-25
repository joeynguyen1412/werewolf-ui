import { Directive, ElementRef, booleanAttribute, computed, inject, input } from "@angular/core"

import { COMPOSITE_FOCUS, useCompositeFocus } from "@/registry/werewolf/angular/lib/composite-focus"
import { StyledPart } from "@/registry/werewolf/angular/lib/part"

// Token bindings mirror components/toolbar.spec.json. A row (or column) of controls with a small gap. Separators are
// 1px lines in the divider color that run across the toolbar.
export const toolbarClassName = "flex w-fit items-center gap-xs font-sans data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch"

export const toolbarGroupClassName = "flex items-center gap-xs in-data-[orientation=vertical]:flex-col in-data-[orientation=vertical]:items-stretch"

export const toolbarSeparatorClassName = [
  "shrink-0 border-border",
  "in-data-[orientation=horizontal]:mx-2xs in-data-[orientation=horizontal]:self-stretch in-data-[orientation=horizontal]:border-s",
  "in-data-[orientation=vertical]:my-2xs in-data-[orientation=vertical]:border-t",
].join(" ")

export type ToolbarOrientation = "horizontal" | "vertical"

/**
 * A row of Buttons, Toggles and ToggleGroups that takes one Tab stop: `<div wwToolbar aria-label="Text">`. The arrow
 * keys, Home and End move between its controls in the order they are written; a ToggleGroup inside leaves its own arrow
 * keys to the toolbar.
 */
@Directive({
  selector: "[wwToolbar]",
  providers: [{ provide: COMPOSITE_FOCUS, useValue: true }],
  host: {
    "data-slot": "toolbar",
    role: "toolbar",
    "data-composite-focus": "",
    "[attr.aria-orientation]": "orientation()",
    "[attr.data-orientation]": "orientation()",
    "[attr.dir]": "dir()",
    "(focusin)": "focus.onFocus($event)",
    "(keydown)": "focus.onKeydown($event)",
  },
})
export class Toolbar extends StyledPart {
  /** horizontal: a row, moved through with Left and Right. vertical: a column, moved through with Up and Down. */
  readonly orientation = input<ToolbarOrientation>("horizontal")
  /** Wraps from the last item to the first and back. Default true. */
  readonly loop = input(true, { transform: booleanAttribute })
  /** Writing direction of the arrow keys. Read from the page when left out. */
  readonly dir = input<"ltr" | "rtl">()
  protected readonly base = toolbarClassName
  protected readonly focus = useCompositeFocus(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, { orientation: this.orientation, loop: this.loop, dir: this.dir })
}

/** A named cluster inside a toolbar, such as the text styles. Its controls stay in the toolbar's single Tab stop. */
@Directive({ selector: "[wwToolbarGroup]", host: { "data-slot": "toolbar-group", role: "group" } })
export class ToolbarGroup extends StyledPart {
  protected readonly base = toolbarGroupClassName
}

/** A line between groups of controls. It runs across the toolbar: vertical in a row, horizontal in a column. */
@Directive({ selector: "[wwToolbarSeparator]", host: { "data-slot": "toolbar-separator", role: "separator", "[attr.aria-orientation]": "across()" } })
export class ToolbarSeparator extends StyledPart {
  private readonly toolbar = inject(Toolbar, { optional: true })
  protected readonly across = computed(() => (this.toolbar?.orientation() === "vertical" ? "horizontal" : "vertical"))
  protected readonly base = toolbarSeparatorClassName
}
