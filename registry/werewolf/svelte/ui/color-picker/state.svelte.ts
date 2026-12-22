import { onMount, untrack } from "svelte"

import { DEFAULT_VALUE, MD_WIDTH, hexToHsv, hsvToHex, normalizeHex, type Axis, type ColorState, type Hsv } from "."

/** The color the picker shows, as HSV so the hue survives grays, and the last committed hex. */
export function useColorState(
  value: () => string | undefined,
  defaultValue: string | undefined,
  onValueChange: (value: string) => void,
  onValueCommit: (value: string) => void,
): ColorState {
  let hsv = $state<Hsv>(hexToHsv(normalizeHex(value() ?? defaultValue) ?? DEFAULT_VALUE))
  const hex = $derived(hsvToHex(hsv))
  // The hex last reported, so an unchanged color reports nothing.
  let shown = untrack(() => hex)
  let committed = $state(shown)
  let axis = $state<Axis>("saturation")

  // Controlled: follow the parent when it sets a color other than the one shown.
  $effect.pre(() => {
    const parsed = normalizeHex(value())
    if (!parsed || parsed === shown) return
    hsv = hexToHsv(parsed, untrack(() => hsv.h))
    shown = parsed
    committed = parsed
  })

  return {
    get hsv() {
      return hsv
    },
    get hex() {
      return hex
    },
    get committed() {
      return committed
    },
    get axis() {
      return axis
    },
    set axis(next) {
      axis = next
    },
    apply(next) {
      hsv = next
      const nextHex = hsvToHex(next)
      if (nextHex === shown) return
      shown = nextHex
      onValueChange(nextHex)
    },
    commit() {
      if (shown === committed) return
      committed = shown
      onValueCommit(shown)
    },
  }
}

/** Whether the screen is md or wider. The server renders the Popover; a narrow screen swaps after mounting. */
export function useIsDesktop(): { readonly current: boolean } {
  let desktop = $state(true)
  onMount(() => {
    const update = () => (desktop = window.innerWidth >= MD_WIDTH)
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  })
  return {
    get current() {
      return desktop
    },
  }
}
