import { DestroyRef, Directive, Injectable, TemplateRef, ViewContainerRef, afterNextRender, inject, signal, untracked, type EmbeddedViewRef } from "@angular/core"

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

const COMMENT = 8

/**
 * The words in an `<ng-content>` that stands in a template (`<ng-template #label><ng-content /></ng-template>`), known
 * before the template is drawn: a list filters options by them, and a message without any draws nothing. Make it in a
 * field, and call `read` in ngAfterContentChecked, so the first render has them and they follow the content.
 */
export class ContentWords {
  private readonly found = signal("")
  readonly text = this.found.asReadonly()
  private view: EmbeddedViewRef<unknown> | null = null
  private observer: MutationObserver | null = null

  constructor(private readonly template: () => TemplateRef<unknown>) {
    const destroyRef = inject(DestroyRef)
    // Words that a component inside the content draws come after the check of the content.
    afterNextRender(() => {
      this.observer = new MutationObserver(() => this.read())
      this.read()
      destroyRef.onDestroy(() => this.observer?.disconnect())
    })
  }

  read() {
    this.view ??= this.template().createEmbeddedView({})
    const nodes = (this.view.rootNodes as Node[]).filter((node) => node.nodeType !== COMMENT)
    for (const node of nodes) this.observer?.observe(node, { characterData: true, childList: true, subtree: true })
    const text = nodes.map((node) => node.textContent).join("").replace(/\s+/g, " ").trim()
    if (untracked(this.found) !== text) this.found.set(text)
  }
}
