import { afterRenderEffect, linkedSignal, type Signal } from "@angular/core"

/**
 * True while something that was on at the first render stays on: a panel open by default, a preset check. Put it on the
 * element as data-initial and write its entrance with not-data-initial:starting, because a starting style also runs when
 * the page first draws. The server renders the attribute too, so the entrance never plays before hydration.
 */
export function useInitial(on: () => boolean): Signal<boolean> {
  return linkedSignal<boolean, boolean>({ source: on, computation: (now, previous) => (previous ? previous.value && now : now) }).asReadonly()
}

/**
 * Keeps a part mounted while its exit animation runs, as the React parts do: it follows `open` on the way in, and on the
 * way out stays true until the animation the closed state starts (data-[state=closed]:animate-exit-*) ends. Without an
 * exit animation, or under reduced motion with none, the part goes at once.
 */
export function usePresence(open: () => boolean, element: () => HTMLElement | undefined): Signal<boolean> {
  const present = linkedSignal<boolean, boolean>({ source: open, computation: (now, previous) => now || (previous?.value ?? false) })
  afterRenderEffect((onCleanup) => {
    if (open() || !present()) return
    onCleanup(afterExit([element()], () => present.set(false)))
  })
  return present.asReadonly()
}

/** Calls `done` when the exit animations of the elements have ended, or at once when there are none. */
export function afterExit(elements: (HTMLElement | undefined)[], done: () => void): () => void {
  const running = new Set<HTMLElement>()
  for (const element of elements) {
    // An element that is not shown plays nothing, and would never report an end.
    if (element?.checkVisibility?.() === false) continue
    const name = element && getComputedStyle(element).animationName
    if (name && name !== "none") running.add(element)
  }
  if (!running.size) {
    done()
    return () => {}
  }
  const ended = (event: AnimationEvent) => {
    if (running.delete(event.target as HTMLElement) && !running.size) done()
  }
  const all = [...running]
  for (const element of all) {
    element.addEventListener("animationend", ended)
    element.addEventListener("animationcancel", ended)
  }
  return () => {
    for (const element of all) {
      element.removeEventListener("animationend", ended)
      element.removeEventListener("animationcancel", ended)
    }
  }
}
