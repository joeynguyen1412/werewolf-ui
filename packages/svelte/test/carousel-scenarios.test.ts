import { stubCarouselLayout } from "../../../apps/docs/test/helpers/carousel-layout"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import data from "../../../apps/docs/test/carousel-scenarios.json"
import { ui } from "./helpers/parity"
import { mountScenarios } from "./helpers/scenarios"

scenarioTests(data as ScenarioData, async ({ props: initial = {} }) => {
  const restore = stubCarouselLayout()
  const controlled = "index" in initial
  const markup = `<button id="before" type="button">Before</button>
{#if held.mounted !== false}
  <div data-carousel-box="" dir={held.boxDir || undefined} style:width={\`\${held.width ?? 400}px\`}>
    <Carousel
      label="Places"
      defaultIndex={held.defaultIndex}
      loop={held.loop ?? true}
      showStepButtons={held.showStepButtons ?? true}
      items={held.slides ?? ["One", "Two", "Three"]}
      ${controlled ? "bind:index={() => held.index, () => {}}" : ""}
      onIndexChange={(value) => app.change("index", value)}
    >
      {#snippet children(name, i)}
        <div>
          <span>{name}</span>
          <button type="button" id={\`slide-\${i}-btn\`} onclick={() => app.change("slideAction", i)}>Action {name}</button>
          {#if i === 0}<input id="slide-0-input" aria-label="Slide 1 note" value="abc" />{/if}
        </div>
      {/snippet}
    </Carousel>
  </div>
{/if}
<button id="after" type="button">After</button>`
  const field = await mountScenarios(ui("carousel", "Carousel"), markup, { ...initial }).catch((error) => {
    restore()
    throw error
  })
  return { ...field, destroy: () => { field.destroy(); restore() } }
})
