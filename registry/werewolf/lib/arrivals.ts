export type Arrivals = {
  /** False until the list has shown its first messages. A message that renders before that was already there. */
  readonly opened: boolean
  /** Registers a message that mounted; returns the function that forgets it. */
  add: (node: HTMLElement) => () => void
  /** Marks the messages added since the last call. */
  settle: () => void
}

/**
 * Tells new messages from ones that were already part of the conversation. Only messages after the last known one
 * arrive; older history loaded above it, or a whole conversation that replaces another, gets data-initial and shows at
 * once. One message in an empty list is the first one sent, so it arrives. Call settle before reading any layout,
 * because that read starts the entrance.
 */
export function createArrivals(): Arrivals {
  const known = new Set<HTMLElement>()
  const pending = new Set<HTMLElement>()
  let opened = false

  const follows = (node: HTMLElement, other: HTMLElement) => Boolean(other.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)

  const settle = () => {
    if (opened && pending.size > 0) {
      let last: HTMLElement | null = null
      for (const node of known) if (!last || follows(node, last)) last = node
      for (const node of pending) {
        const arrives = last ? follows(node, last) : pending.size === 1
        if (!arrives) node.setAttribute("data-initial", "true")
      }
    }
    for (const node of pending) known.add(node)
    pending.clear()
    opened = true
  }

  return {
    get opened() {
      return opened
    },
    add: (node) => {
      pending.add(node)
      // For a message whose own parent rendered it, without a render of the list.
      queueMicrotask(settle)
      return () => {
        pending.delete(node)
        known.delete(node)
      }
    },
    settle,
  }
}
