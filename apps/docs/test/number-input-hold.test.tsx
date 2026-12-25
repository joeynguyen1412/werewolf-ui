// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { createStepButtons } from "@/registry/werewolf/lib/number-input-hold"
import { NumberInput, type NumberInputProps } from "@/registry/werewolf/ui/number-input"
import { mountReact } from "./helpers/mount-react"
import { scenarioTests } from "./helpers/scenarios"
import data from "./number-input-scenarios.json"

scenarioTests(data, ({ props }) =>
  mountReact<Partial<NumberInputProps>>((held, app) => <NumberInput {...held} onValueChange={value => app.change("value", value)} />, { value: 0, ...props }))

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

test("a new press restarts the delay, and two fields do not share a hold", () => {
  const first = vi.fn()
  const second = vi.fn()
  const a = createStepButtons(first)
  const b = createStepButtons(second)
  a.press(1)
  b.press(1)
  vi.advanceTimersByTime(400)
  a.press(-1)
  vi.advanceTimersByTime(50)
  expect(first).not.toHaveBeenCalled()
  expect(second.mock.calls).toEqual([[1]])
  b.cancel()
  vi.advanceTimersByTime(400)
  expect(first.mock.calls).toEqual([[-1]])
  a.cancel()
  expect(vi.getTimerCount()).toBe(0)
})

test("a step that unmounts the field leaves no timer behind", () => {
  const buttons = createStepButtons(() => buttons.cancel())
  buttons.press(1)
  vi.advanceTimersByTime(450)
  expect(vi.getTimerCount()).toBe(0)
})
