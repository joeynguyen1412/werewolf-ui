import { NumberInput } from "@/registry/werewolf/angular/ui/number-input"
import editing from "../../../apps/docs/test/number-input-editing-scenarios.json"
import holding from "../../../apps/docs/test/number-input-scenarios.json"
import scrubbing from "../../../apps/docs/test/number-input-scrubbing-scenarios.json"
import { angularPlays } from "../../../apps/docs/test/helpers/angular-scenarios"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { mountScenarios } from "./helpers/scenarios"

const INPUTS = ["value", "min", "max", "largeStep", "formatOptions", "leadingText", "trailingText", "locale", "disabled", "scrub", "name"]
const template = `@if (held.mounted !== false) {<div [attr.dir]="held.boxDir ?? null"><ww-number-input ${INPUTS.map((name) => `[${name}]="held.${name}"`).join(" ")} [step]="held.step ?? 1" [readonly]="held.readOnly" [clampOnBlur]="held.clampOnBlur ?? true" [showStepButtons]="held.showStepButtons ?? true" (valueChange)="app.change('value', $event, held.cap)" /></div>}`

for (const data of [holding, editing, scrubbing] as ScenarioData[])
  scenarioTests({ ...data, scenarios: data.scenarios.filter(angularPlays) }, ({ props }) => mountScenarios([NumberInput], template, { value: 0, ...props }))
