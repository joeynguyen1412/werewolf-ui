import { flushSync } from "svelte"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { playScenario, scenarios } from "../../../apps/docs/test/number-input-scenarios"
import { mountSvelte, sv, ui } from "./helpers/parity"

type Props = Record<string, unknown>

// The app holds the props, and stores each value the field asks for.
const app = sv(
  ui("number-input", "NumberInput"),
  "<NumberInput {...held} bind:value={held.value} onValueChange={(value) => calls.push(value)} />",
  `let { initial, calls, connect }: { initial: Record<string, unknown>; calls: unknown[]; connect: (set: (props: Record<string, unknown>) => void) => void } = $props()
  // svelte-ignore state_referenced_locally
  let held = $state<Record<string, any>>({ value: 0, ...initial })
  // svelte-ignore state_referenced_locally
  connect((props) => Object.assign(held, props))`,
)

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

test.each(scenarios)("$name", async scenario => {
  const calls: unknown[] = []
  let set!: (props: Props) => void
  const { host, destroy } = await mountSvelte(app, { initial: scenario.props ?? {}, calls, connect: (next: typeof set) => { set = next } })
  const flush = (run: () => unknown) => { run(); flushSync() }
  try {
    await playScenario(scenario, { root: host, calls, set: props => flush(() => set(props)), flush })
  } finally {
    destroy()
  }
  // Svelte clears its own event record on a zero timer.
  vi.advanceTimersByTime(0)
  expect(vi.getTimerCount()).toBe(0)
})
