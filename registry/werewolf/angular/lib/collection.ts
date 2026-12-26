import { DestroyRef, afterEveryRender, inject, signal, type Signal } from "@angular/core"

/** The items of a group (tabs, radios, list rows), in page order. Each adds itself, wherever an app's own components put it. */
export class Collection<T extends { readonly element: HTMLElement }> {
  private readonly list = signal<readonly T[]>([])
  readonly items: Signal<readonly T[]> = this.list.asReadonly()

  constructor() {
    // Items join as they are made, which is page order until one is inserted in front or moved.
    afterEveryRender({
      read: () => {
        const items = this.list()
        const isAfter = (a: T, b: T) => Boolean(b.element.compareDocumentPosition(a.element) & Node.DOCUMENT_POSITION_FOLLOWING)
        if (items.every((item, index) => index === 0 || isAfter(item, items[index - 1]))) return
        this.list.set([...items].sort((a, b) => (isAfter(a, b) ? 1 : -1)))
      },
    })
  }

  /**
   * Adds an item for as long as it is on the page. An item calls it while it is being made, or passes its DestroyRef to
   * call it later: from ngOnInit, for a group with an effect that reads the item's required inputs.
   */
  join(item: T, destroyRef = inject(DestroyRef)) {
    this.list.update((items) => [...items, item])
    destroyRef.onDestroy(() => this.list.update((items) => items.filter((other) => other !== item)))
  }
}
