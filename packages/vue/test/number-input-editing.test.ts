import { h } from "vue"

import { NumberInput } from "@/registry/werewolf/vue/ui/number-input"
import { scenarioTests } from "../../../apps/docs/test/helpers/scenarios"
import data from "../../../apps/docs/test/number-input-editing-scenarios.json"
import { mountVue } from "./helpers/scenarios"

scenarioTests(data, ({ props }) =>
  mountVue(
    ({ cap, ...held }, app) => h(NumberInput, { ...held, "onUpdate:value": (value: number | null) => app.change("value", value, cap as number | undefined) }),
    { value: 0, ...props },
  ))
