import { Directive, ElementRef, HostAttributeToken, Renderer2, afterNextRender, computed, inject, input, reflectComponentType, type OnInit } from "@angular/core"
import type { ClassValue } from "cn"

import { cn } from "@/registry/werewolf/lib/utils"

export type { ClassValue }

/** A part that is one element around your content (`<div wwCard>`): its classes, and yours over them. */
@Directive({ host: { "[class]": "classes()" } })
export abstract class StyledPart {
  /** Classes of your own. They replace the defaults they conflict with. */
  readonly class = input<ClassValue>()

  protected readonly classes = computed(() => {
    const base = this.base
    return cn(typeof base === "function" ? base() : base, this.class())
  })

  /** The part's own classes, or a function when they follow an input. */
  protected abstract readonly base: string | (() => ClassValue)
}

/**
 * A component that draws its own elements (`<ww-switch>`, `<ww-input>`): its tag takes no part in the layout, and what
 * an app writes on the tag goes to the element inside. `class` is an input, and every other plain attribute (`id`,
 * `data-testid`, `autocomplete`, `style`) lands in `rest`, which the component puts on that element with `[wwRest]`. Only
 * what the template writes out gets there: a bound `[style.width]` stays on the tag, where it does nothing.
 */
@Directive({ host: { style: "display: contents" } })
export abstract class Part {
  /** Classes for the element inside. They replace the defaults they conflict with. */
  readonly class = input<ClassValue>()

  protected readonly rest = takeAttributes(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, this.constructor)
}

// HTML keeps attribute names in lowercase, whatever the template wrote (dismissLabel is dismisslabel here).
function takeAttributes(host: HTMLElement, type: Function): Record<string, string> {
  const inputs = new Set(reflectComponentType(type as never)?.inputs.map((entry) => entry.templateName.toLowerCase()))
  const rest: Record<string, string> = {}
  for (const { name, value } of Array.from(host.attributes)) {
    // Angular's own, and the names of the directives beside the component.
    if (/^(?:_?ng|ww[a-z]|formcontrol|formfield)/.test(name)) continue
    if (name === "style") {
      const style = value.replace(/^display:\s*contents;?\s*/, "")
      if (style) rest["style"] = style
      host.setAttribute("style", "display: contents")
      continue
    }
    // Left on the tag too, an id or a title would name two elements.
    host.removeAttribute(name)
    if (!inputs.has(name)) rest[name] = value
  }
  return rest
}

/**
 * Names the element a directive sits on (`dialog-trigger`), over the name of a component on the same tag (`button`), as
 * the React parts do. A `data-slot` the app wrote stays. Call it in a constructor.
 */
export function useSlot(name: string) {
  const own = inject(new HostAttributeToken("data-slot"), { optional: true })
  if (own === null) inject(Renderer2).setAttribute(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, "data-slot", name)
}

/**
 * Listens on an element the part shares with the app (`<button wwToggle (click)="…">`). The app's own handler runs
 * first, so `preventDefault()` in it leaves the part as it is, as with the React parts: Angular would run a host listener
 * ahead of it. Call it in a constructor.
 */
export function listenAfterApp<K extends keyof HTMLElementEventMap>(type: K, listener: (event: HTMLElementEventMap[K]) => void) {
  const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  afterNextRender(() => {
    element.addEventListener(type, (event) => {
      if (!event.defaultPrevented) listener(event)
    })
  })
}

/** Puts the attributes an app wrote on the component's tag on this element. They win over the component's own. */
@Directive({ selector: "[wwRest]" })
export class Rest implements OnInit {
  readonly wwRest = input.required<Record<string, string>>()
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  private readonly renderer = inject(Renderer2)

  ngOnInit() {
    for (const [name, value] of Object.entries(this.wwRest())) {
      const own = name === "style" && this.element.getAttribute("style")
      this.renderer.setAttribute(this.element, name, own ? `${own}; ${value}` : value)
    }
  }
}
