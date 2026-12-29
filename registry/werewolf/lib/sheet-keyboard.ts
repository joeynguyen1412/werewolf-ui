// Three 44px touch rows: a label, its field and the start of the next one. With less room than that between a fixed
// header and a fixed footer, the field being typed in is cut off.
const minimumRoom = 132

// Room for the focus ring around a revealed field, so the edge of the scrolling area does not cut it.
const ringRoom = 8

const scrolls = (node: Element) => /auto|scroll/.test(getComputedStyle(node).overflowY)

/**
 * Keeps a bottom sheet clear of the on-screen keyboard. Neither iOS Safari nor Android Chrome (by default) shrinks the
 * layout viewport for the keyboard, so a fixed sheet ends up under it. The visual viewport does shrink: the inset is
 * the part of the layout viewport below it. Pinch zoom shrinks it too, so a zoomed page is left alone.
 *
 * While the keyboard is open the sheet carries data-keyboard, --sheet-keyboard-inset (its clear bottom border)
 * and --sheet-visible-height (its cap). The sheet reaches down behind the keyboard instead of ending above it, because
 * Android browsers with a bottom toolbar report a viewport one toolbar too short, and the page would show in that gap.
 * data-keyboard is "tight" when the header and the footer would leave the focused field less than minimumRoom: then
 * nothing stays fixed and the whole sheet scrolls.
 *
 * Returns a function that stops and clears everything.
 */
export function followKeyboard(content: HTMLElement): () => void {
  const viewport = typeof window === "undefined" ? undefined : window.visualViewport
  if (!viewport) return () => {}

  const body = () => content.querySelector<HTMLElement>('[data-slot="sheet-body"]') ?? content
  const focused = () => {
    const field = document.activeElement
    return field instanceof HTMLElement && field !== content && content.contains(field) ? field : null
  }
  // A form can bring its own scrolling area between its own header and footer.
  const scrollerOf = (field: HTMLElement | null, matches: (node: HTMLElement) => boolean) => {
    for (let node = field?.parentElement; node && node !== content; node = node.parentElement) if (matches(node)) return node
    return body()
  }

  // What stays fixed around the scrolling area, and how much that area holds. Read once per keyboard, before
  // anything on the sheet changes: the clear border arrives at once but the height eases to its new cap, so for the first
  // frames the scrolling area has no height at all.
  let fixed = 0
  let natural = 0
  const measureRoom = () => {
    const scroller = scrollerOf(focused(), scrolls)
    fixed = content.offsetHeight - scroller.clientHeight
    natural = scroller.scrollHeight
  }

  const revealFocus = () => {
    const field = focused()
    if (!field) return
    const tight = content.dataset["keyboard"] === "tight"
    const scroller = tight ? content : scrollerOf(field, (node) => scrolls(node) && node.scrollHeight > node.clientHeight)
    const box = scroller.getBoundingClientRect()
    const target = field.getBoundingClientRect()
    const below = target.bottom + ringRoom - Math.min(box.bottom, viewport.offsetTop + viewport.height)
    const above = box.top + ringRoom - target.top
    // A field taller than the room shows its start.
    const delta = below > 0 ? Math.min(below, -above) : above > 0 ? -above : 0
    // Smooth or instant comes from the scroller's motion-safe:scroll-smooth, so reduced motion jumps.
    if (delta) scroller.scrollBy({ top: delta })
  }

  const clear = () => {
    content.style.removeProperty("--sheet-keyboard-inset")
    content.style.removeProperty("--sheet-visible-height")
    delete content.dataset["keyboard"]
  }

  const update = () => {
    const zoomed = Math.abs(viewport.scale - 1) > 0.01
    const inset = zoomed ? 0 : Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop))
    if (inset === 0) {
      clear()
      return
    }
    if (!content.dataset["keyboard"]) measureRoom()
    content.style.setProperty("--sheet-keyboard-inset", `${inset}px`)
    content.style.setProperty("--sheet-visible-height", `${Math.round(viewport.height)}px`)
    content.dataset["keyboard"] = viewport.height - fixed < Math.min(natural, minimumRoom) ? "tight" : "open"
    revealFocus()
  }

  // The keyboard usually opens after the focus moves, so the next viewport resize reveals the field; when it is
  // already open, reveal it at once.
  const onFocusIn = () => {
    if (content.dataset["keyboard"]) revealFocus()
  }
  // The sheet eases to its new height, so the field can still be covered after the viewport has settled.
  const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onFocusIn)

  update()
  observer?.observe(content)
  viewport.addEventListener("resize", update)
  viewport.addEventListener("scroll", update)
  content.addEventListener("focusin", onFocusIn)
  return () => {
    observer?.disconnect()
    viewport.removeEventListener("resize", update)
    viewport.removeEventListener("scroll", update)
    content.removeEventListener("focusin", onFocusIn)
    clear()
  }
}

let rootLocks = 0
let prevRootOverflow = ""

/** Locks `<html>` scrolling when the root element scrolls independently of `<body>`, preserving any external lock. */
export function lockRootScroll(): () => void {
  if (typeof document === "undefined") return () => {}
  const { style } = document.documentElement
  if (rootLocks++ === 0) {
    prevRootOverflow = style.overflowY
    style.overflowY = "hidden"
  }
  return () => {
    if (--rootLocks === 0) style.overflowY = prevRootOverflow
  }
}
