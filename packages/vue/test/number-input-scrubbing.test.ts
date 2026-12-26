import { h } from "vue"

import { NumberInput } from "@/registry/werewolf/vue/ui/number-input"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import data from "../../../apps/docs/test/number-input-scrubbing-scenarios.json"
import { mountVue } from "./helpers/scenarios"

scenarioTests(data as ScenarioData, ({ props }) =>
  mountVue(
    ({ cap, mounted = true, boxDir, ...held }, app) =>
      mounted
        ? h("div", { dir: boxDir }, [h(NumberInput, { ...held, "onUpdate:value": (value: number | null) => app.change("value", value, cap as number | undefined) })])
        : null,
    { ...props },
  ))
