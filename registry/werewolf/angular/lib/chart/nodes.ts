import { ChangeDetectionStrategy, Component, ElementRef, Renderer2, inject, input, type OnChanges } from "@angular/core"

import { chartEntries, type ChartElement, type ChartNode } from "./h"

/** One node on the page, with the tree it was drawn from. */
type Drawn = { readonly element: Node; readonly type: string; readonly svg: boolean; id: string; props: Record<string, unknown>; children: Drawn[]; readonly handlers: Map<string, () => void> }

const drawn = (element: Node, type: string, svg: boolean): Drawn => ({ element, type, svg, id: "", props: {}, children: [], handlers: new Map() })

const attributeText = (name: string, value: unknown) => {
  if (value === null || value === undefined) return null
  if (typeof value === "boolean" && !/^(?:aria|data)-/.test(name)) return value ? "" : null
  return String(value)
}

/**
 * Draws a chart tree from createElement in the element it is on, ahead of what the template puts there. A redraw keeps
 * each element in place and writes only what changed, so a mark keeps its hover and its transition. The server draws it
 * too, and the browser draws its own copy over that one.
 */
@Component({
  selector: "[wwChartNodes]",
  template: "<ng-content />",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { ngSkipHydration: "true" },
})
export class ChartNodes implements OnChanges {
  readonly wwChartNodes = input.required<ChartNode>()

  private readonly renderer = inject(Renderer2)
  private readonly root = drawn(inject<ElementRef<Element>>(ElementRef).nativeElement, "", false)

  ngOnChanges() {
    this.draw(this.root, this.wwChartNodes(), (this.root.element as Element).tagName.toLowerCase() === "svg")
  }

  private draw(parent: Drawn, nodes: ChartNode, svg: boolean) {
    const { renderer } = this
    const last = parent.children.at(-1)
    let before = last ? last.element.nextSibling : parent.element.firstChild
    const left = new Map(parent.children.map((child) => [child.id, child]))
    parent.children = chartEntries(nodes).map(({ id, node }) => {
      const type = typeof node === "string" ? "" : node.type
      let child = left.get(id)
      if (child?.type === type) left.delete(id)
      else {
        const inSvg = svg || type === "svg"
        child = drawn(type ? renderer.createElement(type, inSvg ? "svg" : undefined) : renderer.createText(node as string), type, inSvg)
        child.id = id
        if (!type) child.props = { text: node }
      }
      if (typeof node !== "string") this.update(child, node)
      else if (child.props["text"] !== node) {
        renderer.setValue(child.element, node)
        child.props = { text: node }
      }
      return child
    })
    for (const old of left.values()) renderer.removeChild(parent.element, old.element)
    for (const { element } of [...parent.children].reverse()) {
      if (element.parentNode !== parent.element || element.nextSibling !== before) renderer.insertBefore(parent.element, element, before)
      before = element as ChildNode
    }
  }

  private update(child: Drawn, node: ChartElement) {
    const { renderer } = this
    const { element, props, handlers } = child
    child.props = node.props
    for (const name of new Set([...Object.keys(props), ...Object.keys(node.props)])) {
      const value = node.props[name]
      if (/^on[a-z]/.test(name)) {
        if (value && !handlers.has(name)) handlers.set(name, renderer.listen(element, name.slice(2), (event) => (child.props[name] as ((event: Event) => void) | undefined)?.(event)))
      } else if (value !== props[name]) {
        const text = attributeText(name, value)
        if (text === null) renderer.removeAttribute(element, name)
        else renderer.setAttribute(element, name, text)
      }
    }
    this.draw(child, node.children, child.svg)
  }
}
