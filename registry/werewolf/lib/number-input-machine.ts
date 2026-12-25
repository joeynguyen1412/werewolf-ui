type Direction = -1 | 1
type State = "idle" | "waiting" | "repeating" | "released"
type Event = "press" | "tick" | "release" | "leave" | "cancel" | "click"

export function transitionStep(state: State, event: Event): State {
  switch (event) {
    case "press":
      return "waiting"
    case "tick":
      return state === "waiting" ? "repeating" : state
    case "release":
      return state === "repeating" ? "released" : "idle"
    // Touch can leave the button between pointerup and its synthesized click.
    case "leave":
      return state === "released" ? state : "idle"
    case "cancel":
      return "idle"
    case "click":
      return state === "released" ? "idle" : state
  }
}

export function createStepButtons(step: (direction: Direction) => void) {
  let state: State = "idle"
  let delay: number | undefined
  let interval: number | undefined

  function stop(event: "release" | "leave" | "cancel") {
    if (delay !== undefined) window.clearTimeout(delay)
    if (interval !== undefined) window.clearInterval(interval)
    delay = interval = undefined
    state = transitionStep(state, event)
  }

  return {
    press(direction: Direction) {
      stop("cancel")
      state = transitionStep(state, "press")
      delay = window.setTimeout(() => {
        state = transitionStep(state, "tick")
        // A step can synchronously unmount the field, so cleanup must already own the interval.
        interval = window.setInterval(() => step(direction), 100)
        step(direction)
      }, 450)
    },
    release: () => stop("release"),
    leave: () => stop("leave"),
    cancel: () => stop("cancel"),
    click(direction: Direction) {
      const activate = state === "idle"
      state = transitionStep(state, "click")
      if (activate) step(direction)
    },
  }
}
