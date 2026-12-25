type Direction = -1 | 1

/** Press and hold for a pair of step buttons: one step per click, and while held a step after 450 ms, then every 100 ms. */
export function createStepButtons(step: (direction: Direction) => void) {
  let delay: number | undefined
  let interval: number | undefined
  // The button whose hold already stepped. Releasing on it sends a click that must not step again.
  let repeated: Direction | undefined
  let skipClick = false

  function stop() {
    window.clearTimeout(delay)
    window.clearInterval(interval)
  }
  function cancel() {
    stop()
    repeated = undefined
    skipClick = false
  }

  return {
    press(direction: Direction, button?: number) {
      // Only the primary button (0) holds. Events that carry no button count as primary.
      if (button) return
      cancel()
      delay = window.setTimeout(() => {
        repeated = direction
        // A step can unmount the field, so the interval has to exist before it runs.
        interval = window.setInterval(() => step(direction), 100)
        step(direction)
      }, 450)
    },
    release(direction: Direction) {
      stop()
      skipClick = repeated === direction
      repeated = undefined
    },
    // Keeps what a release set: on touch the leave comes between the release and its click.
    leave: stop,
    cancel,
    click(direction: Direction) {
      const skip = skipClick
      cancel()
      if (!skip) step(direction)
    },
  }
}
