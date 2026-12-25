// The app around a component in its scenarios. The unit suites and the browser scenes share it, so it imports nothing.

export type ScenarioApp = {
  /** What the component asked for, per prop, in order. */
  calls: Record<string, unknown[]>
  /** The component's change callback. The app records the value and stores it, unless it is holding. */
  change: (prop: string, value: unknown) => void
  /** From now on, stores nothing the component asks for. An app that rejects a change never accepts it. */
  hold: () => void
  /** Stores the latest value asked for each prop while holding, and keeps holding. */
  accept: () => void
}

export function createScenarioApp(store: (props: Record<string, unknown>) => void): ScenarioApp {
  const calls: Record<string, unknown[]> = {}
  let held: Map<string, unknown> | undefined
  return {
    calls,
    change(prop, value) {
      ;(calls[prop] ??= []).push(value)
      if (held) held.set(prop, value)
      else store({ [prop]: value })
    },
    hold() {
      held ??= new Map()
    },
    accept() {
      for (const [prop, value] of held ?? []) store({ [prop]: value })
      held?.clear()
    },
  }
}
