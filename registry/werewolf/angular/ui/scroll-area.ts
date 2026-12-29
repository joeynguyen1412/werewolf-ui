import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, signal, viewChild } from "@angular/core"

import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

// A grid track stays within max-height even when the root has no explicit height.
export const scrollAreaRootClassName = "relative grid min-h-0 grid-rows-[minmax(0,1fr)] overflow-hidden"

export const scrollAreaViewportClassName = [
  "min-h-0 w-full overscroll-contain outline-hidden focus-visible:focus-ring",
  "[scrollbar-width:thin] [scrollbar-color:var(--color-border-strong)_transparent]",
].join(" ")

export const scrollAreaOrientationClassName = {
  vertical: "overflow-x-hidden overflow-y-auto",
  horizontal: "overflow-x-auto overflow-y-hidden",
  both: "overflow-auto",
} as const

export const scrollAreaTypeClassName = {
  auto: "",
  always: "[scrollbar-gutter:stable]",
} as const

export type ScrollAreaOrientation = keyof typeof scrollAreaOrientationClassName

export type ScrollAreaType = keyof typeof scrollAreaTypeClassName

// A region that holds no control of its own takes focus itself, so a keyboard user can still scroll it.
export function hasFocusableChild(viewport: HTMLDivElement | null): boolean {
  if (!viewport) return false
  return [...viewport.querySelectorAll("*")].some((node) => {
    const element = node as HTMLElement
    if (element.tabIndex < 0 || element.matches(":disabled")) return false

    for (let ancestor: HTMLElement | null = element; ancestor; ancestor = ancestor.parentElement) {
      if (ancestor.hidden || ancestor.inert || ancestor.getAttribute("aria-hidden") === "true") return false
      const style = window.getComputedStyle(ancestor)
      if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse") return false
    }

    return true
  })
}

/** `<ww-scroll-area label="Release notes" class="h-60">…</ww-scroll-area>` */
@Component({
  selector: "ww-scroll-area",
  imports: [Rest],
  template: `
    <div data-slot="scroll-area" [class]="rootClasses()">
      <!-- A named region with no control inside takes focus itself, so a keyboard user can still scroll it. -->
      <div
        #viewport
        data-slot="scroll-area-viewport"
        [attr.data-orientation]="orientation()"
        [attr.data-type]="type()"
        role="region"
        [attr.aria-label]="label() ?? ariaLabel()"
        [attr.tabindex]="tabindex() ?? (hasFocusableChildren() ? null : 0)"
        [class]="viewportClasses()"
        [wwRest]="rest"
      ><ng-content /></div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScrollArea extends Part {
  /** Which axes scroll. */
  readonly orientation = input<ScrollAreaOrientation>("vertical")
  /** auto uses the native overflow behavior; always reserves scrollbar space. */
  readonly type = input<ScrollAreaType>("auto")
  /** Accessible name for the scrolling region when it can take focus. */
  readonly label = input<string>()
  readonly ariaLabel = input<string | null>(null, { alias: "aria-label" })
  readonly tabindex = input<number | string>()

  private readonly viewport = viewChild.required<ElementRef<HTMLDivElement>>("viewport")
  protected readonly hasFocusableChildren = signal(false)
  protected readonly rootClasses = computed(() => cn(scrollAreaRootClassName, this.class()))
  protected readonly viewportClasses = computed(() => cn(scrollAreaViewportClassName, scrollAreaOrientationClassName[this.orientation()], scrollAreaTypeClassName[this.type()]))

  constructor() {
    super()
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const element = this.viewport().nativeElement
      const update = () => this.hasFocusableChildren.set(hasFocusableChild(element))
      update()
      const observer = new MutationObserver(update)
      observer.observe(element, { attributes: true, childList: true, subtree: true })
      window.addEventListener("resize", update)
      destroyRef.onDestroy(() => {
        observer.disconnect()
        window.removeEventListener("resize", update)
      })
    })
  }
}
