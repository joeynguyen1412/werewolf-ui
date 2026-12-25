import { Directive, Injectable, TemplateRef, ViewContainerRef, inject, signal, untracked, type EmbeddedViewRef } from "@angular/core"

/** Text, or a template for richer content. */
export type Content = string | TemplateRef<unknown> | null | undefined

export const isTemplate = (content: unknown): content is TemplateRef<unknown> => content instanceof TemplateRef

/** Whether an `<ng-content>` got anything: `empty` turns true when a NoContent stands in for it. */
@Injectable()
export class ContentState {
  readonly empty = signal(false)
}

/**
 * The fallback of an `<ng-content>`, which Angular draws only when nothing was put there: it tells the ContentState
 * around it. `<ng-content><ng-container wwNoContent /></ng-content>`.
 */
@Directive({ selector: "ng-container[wwNoContent]" })
export class NoContent {
  constructor() {
    inject(ContentState).empty.set(true)
  }
}

/**
 * Draws the element it is on only when the `<ng-content>` inside it got something:
 * `<div *wwIfContent><ng-content><ng-container wwNoContent /></ng-content></div>`.
 *
 * A component that also takes `<ng-template #icon>` slots puts an `<ng-content select="ng-template" />` beside it, or
 * those would count as content.
 */
@Directive({ selector: "[wwIfContent]", providers: [ContentState] })
export class IfContent {
  constructor() {
    const container = inject(ViewContainerRef)
    container.createEmbeddedView(inject<TemplateRef<unknown>>(TemplateRef))
    if (inject(ContentState).empty()) container.clear()
  }
}

/**
 * Whether the `<ng-content>` in a template got anything, for a component that draws another shape without it. Provide
 * ContentState, put the content in a template, and call this in ngOnInit:
 * `<ng-template #body><ng-content><ng-container wwNoContent /></ng-content></ng-template>`.
 */
export function hasContent(template: TemplateRef<unknown>, state: ContentState): boolean {
  template.createEmbeddedView({}).destroy()
  return !state.empty()
}

/**
 * The words in an `<ng-content>` that stands in a template (`<ng-template #label><ng-content /></ng-template>`), known
 * before the template is drawn: a list filters options by them. Call `read` in ngAfterContentChecked, so they follow the
 * content, as with another language.
 */
export class ContentWords {
  readonly text = signal("")
  private view: EmbeddedViewRef<unknown> | null = null

  read(template: TemplateRef<unknown>) {
    this.view ??= template.createEmbeddedView({})
    const nodes = this.view.rootNodes as Node[]
    const text = nodes.map((node) => (node.nodeType === 8 ? "" : node.textContent)).join("").replace(/\s+/g, " ").trim()
    if (untracked(this.text) !== text) this.text.set(text)
  }
}
