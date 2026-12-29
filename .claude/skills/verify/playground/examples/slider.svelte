<script lang="ts">
  import { Slider } from "@/registry/werewolf/svelte/ui/slider"
  import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

  let props = $state<Record<string, any>>({ value: [50], ...(window as any).scenarioProps })
  const set = (next: Record<string, unknown>) => Object.assign(props, next)
  const app = createScenarioApp(set)
  Object.assign(window, { scenarioApp: app, set })
</script>

<span id="slider-label">Range</span>
<button id="prev" type="button">Prev</button>
{#if props.mounted !== false}
  <div dir={props.boxDir} style:width={props.orientation === "vertical" ? undefined : "200px"} style:height={props.orientation === "vertical" ? "200px" : undefined}>
    <Slider
      {...props}
      aria-label={props.ariaLabelledby ? undefined : "Volume"}
      aria-labelledby={props.ariaLabelledby}
      bind:value={() => props.value, () => {}}
      onValueChange={(value) => app.change("value", value)}
    />
  </div>
{/if}
<button id="next" type="button">Next</button>
