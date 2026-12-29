import { afterEach, beforeEach } from "vitest"
import { h } from "vue"

import { Calendar } from "@/registry/werewolf/vue/ui/calendar"
import data from "../../../apps/docs/test/calendar-scenarios.json"
import { calendarProps, handleDateChange } from "../../../apps/docs/test/helpers/date-picker-app"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { mountVue } from "./helpers/scenarios"

beforeEach(() => {
  window.innerWidth = 1024
})

afterEach(() => {
  document.body.innerHTML = ""
})

scenarioTests(data as unknown as ScenarioData, ({ props: initial = {} }) =>
  mountVue(
    (held, app) =>
      h("div", [
        h("button", { type: "button", id: "prev" }, "Prev"),
        held.mounted === false
          ? null
          : h(Calendar, {
              ...calendarProps(held, initial),
              "onUpdate:value": (value: unknown) => handleDateChange(held, app, value),
            }),
        h("button", { type: "button", id: "next" }, "Next"),
        h("p", { id: "outside" }, "Outside"),
      ]),
    initial,
  ),
)
