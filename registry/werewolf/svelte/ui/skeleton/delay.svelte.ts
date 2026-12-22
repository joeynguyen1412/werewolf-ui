/**
 * Whether to show a skeleton for work that is loading. Nothing for the first `delay` ms, so a fast load never flashes
 * a skeleton; once shown, at least `minDuration` ms, so it never blinks. Turns false again when both are over. Pass a
 * getter, `useSkeletonDelay(() => loading)`, and read `.current`.
 */
export function useSkeletonDelay(loading: () => boolean, { delay = 150, minDuration = 300 }: { delay?: number; minDuration?: number } = {}) {
  let shown = $state(false)
  let shownAt = 0
  $effect(() => {
    const isLoading = loading()
    const isShown = shown
    let timer: ReturnType<typeof setTimeout> | undefined
    if (isLoading && !isShown) {
      timer = setTimeout(() => {
        shownAt = Date.now()
        shown = true
      }, delay)
    } else if (!isLoading && isShown) {
      timer = setTimeout(() => (shown = false), Math.max(0, shownAt + minDuration - Date.now()))
    }
    return () => clearTimeout(timer)
  })
  return {
    get current() {
      return shown
    },
  }
}
