import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { stubSliderLayout } from "../../../apps/docs/test/helpers/slider-layout"
import data from "../../../apps/docs/test/slider-scenarios.json"
import { ui } from "./helpers/parity"
import { mountScenarios } from "./helpers/scenarios"

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

scenarioTests(data as ScenarioData, async ({ props }) => {
  const restore = stubSliderLayout()
  const field = await mountScenarios(
    ui("slider", "Slider"),
    `<span id="slider-label">Range</span>
<button id="prev" type="button">Prev</button>
{#if held.mounted !== false}
  <div dir={held.boxDir || undefined} style:width={held.orientation === "vertical" ? undefined : "200px"} style:height={held.orientation === "vertical" ? "200px" : undefined}>
    <Slider
      {...held}
      aria-label={held.ariaLabelledby ? undefined : "Volume"}
      aria-labelledby={held.ariaLabelledby}
      bind:value={() => held.value, () => {}}
      onValueChange={(value) => app.change("value", value)}
    />
  </div>
{/if}
<button id="next" type="button">Next</button>`,
    { value: [50], ...props },
  ).catch((error) => {
    restore()
    throw error
  })
  return { ...field, destroy: () => { field.destroy(); restore() } }
})
