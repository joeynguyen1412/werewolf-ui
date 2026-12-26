// @vitest-environment jsdom
import { NumberInput, type NumberInputProps } from "@/registry/werewolf/ui/number-input"
import { mountReact } from "./helpers/mount-react"
import { scenarioTests, type ScenarioData } from "./helpers/scenarios"
import data from "./number-input-scrubbing-scenarios.json"

type Held = Partial<NumberInputProps> & { cap?: number; mounted?: boolean; boxDir?: string }

scenarioTests(data as ScenarioData, ({ props }) =>
  mountReact<Held>(({ cap, mounted = true, boxDir, ...held }, app) =>
    mounted && <div dir={boxDir}><NumberInput {...held} onValueChange={value => app.change("value", value, cap)} /></div>, { ...(props as Held) }))
