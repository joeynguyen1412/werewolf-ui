import { mount } from "@vue/test-utils"
import { nextTick } from "vue"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { NumberInput } from "@/registry/werewolf/vue/ui/number-input"
import { playScenario, scenarios } from "../../../apps/docs/test/number-input-scenarios"

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

test.each(scenarios)("$name", async scenario => {
  const calls: unknown[] = []
  const wrapper = mount(NumberInput, {
    attachTo: document.body,
    props: {
      value: 0,
      ...scenario.props,
      "onUpdate:value": (value: number | null) => {
        calls.push(value)
        void wrapper.setProps({ value })
      },
    },
  })
  // Vue drops an event that carries the same time as the mount, and the fake clock stands still.
  vi.advanceTimersByTime(1)
  try {
    await playScenario(scenario, {
      root: wrapper.element as Element,
      calls,
      set: props => wrapper.setProps(props),
      flush: async run => { run(); await nextTick() },
    })
  } finally {
    wrapper.unmount()
  }
  expect(vi.getTimerCount()).toBe(0)
})
