// jsdom has no layout. These boxes stack SortableList rows the way a browser does, by each row's height style and its
// slide, so the React, Vue and Svelte scenarios drag over the same rows.
const ROW = '[data-slot="sortable-list-item"]'
const HEIGHT = 48
const GAP = 4

export function stubSortableLayout(): () => void {
  const measure = Element.prototype.getBoundingClientRect
  const heightOf = (row: Element) => Number.parseFloat((row as HTMLElement).style.height) || HEIGHT
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const row = this.closest<HTMLElement>(ROW)
    if (!row) return measure.call(this)
    const above = [...row.parentElement!.children].slice(0, [...row.parentElement!.children].indexOf(row))
    const top = above.reduce((sum, other) => sum + heightOf(other) + GAP, Number.parseFloat(row.style.translate.split(" ")[1] ?? "") || 0)
    const height = heightOf(row)
    return { x: 0, y: top, top, left: 0, right: 200, width: 200, height, bottom: top + height, toJSON() {} }
  }
  return () => {
    Element.prototype.getBoundingClientRect = measure
  }
}
