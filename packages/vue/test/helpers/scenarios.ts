// Mounts a Vue component inside the app its scenarios talk to. render returns the component with the app's props and
// change callbacks, as h() writes it.
import { mount } from "@vue/test-utils"
import { defineComponent, nextTick, shallowRef, type VNodeChild } from "vue"

import { createScenarioApp, type ScenarioApp } from "../../../../apps/docs/test/helpers/scenario-app"
import type { Field } from "../../../../apps/docs/test/helpers/scenarios"

export function mountVue(render: (props: Record<string, unknown>, app: ScenarioApp) => VNodeChild, initial: Record<string, unknown>): Field {
  const held = shallowRef(initial)
  const set = (props: Record<string, unknown>) => { held.value = { ...held.value, ...props } }
  const app = createScenarioApp(set)
  const wrapper = mount(defineComponent({ setup: () => () => render(held.value, app) }), { attachTo: document.body })
  return {
    app,
    set,
    flush: async run => { run(); await nextTick() },
    destroy: () => wrapper.unmount(),
  }
}
