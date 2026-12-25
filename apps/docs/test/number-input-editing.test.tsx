// @vitest-environment jsdom
import { NumberInput, type NumberInputProps } from "@/registry/werewolf/ui/number-input"
import { mountReact } from "./helpers/mount-react"
import { scenarioTests } from "./helpers/scenarios"
import data from "./number-input-editing-scenarios.json"

type Held = Partial<NumberInputProps> & { cap?: number }

scenarioTests(data, ({ props }) =>
  mountReact<Held>(({ cap, ...held }, app) => <NumberInput {...held} onValueChange={value => app.change("value", value, cap)} />, { value: 0, ...props }))
