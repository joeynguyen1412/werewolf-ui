/**
 * True while something that was on at the first render stays on: a panel open by default, a preset check. Put it on the
 * element as data-initial and write its entrance with not-data-initial:starting, because a starting style also runs when
 * the page first draws. The server renders the attribute too, so the entrance never plays before hydration.
 */
export function useInitial(on: () => boolean): { readonly current: boolean } {
  let initial = $state(on())
  $effect.pre(() => {
    if (initial && !on()) initial = false
  })
  return {
    get current() {
      return initial
    },
  }
}

/**
 * Keeps a part mounted while its exit animation runs, as the React parts do: `present` follows `open` on the way in,
 * and on the way out stays true until the animation the closed state starts (data-[state=closed]:animate-exit-*) ends.
 * Without an exit animation, or under reduced motion with none, the part goes at once. Attach `attach` to the part.
 */
export function usePresence(open: () => boolean) {
  let present = $state(open())
  let node = $state<HTMLElement | null>(null)

  $effect(() => {
    if (open()) {
      present = true
      return
    }
    const el = node
    if (!el || !present) {
      present = false
      return
    }
    const name = getComputedStyle(el).animationName
    if (!name || name === "none") {
      present = false
      return
    }
    const done = (event: AnimationEvent) => {
      if (event.target === el) present = false
    }
    el.addEventListener("animationend", done)
    el.addEventListener("animationcancel", done)
    return () => {
      el.removeEventListener("animationend", done)
      el.removeEventListener("animationcancel", done)
    }
  })

  return {
    get present() {
      return present
    },
    attach: (el: HTMLElement) => {
      node = el
      return () => {
        if (node === el) node = null
      }
    },
  }
}
