<script lang="ts">
  import { Carousel } from "@/registry/werewolf/svelte/ui/carousel"
  import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

  const initial: Record<string, any> = (window as any).scenarioProps ?? {}
  const controlled = "index" in initial
  let props = $state<Record<string, any>>({ ...initial })
  let ownIndex = $state<number | undefined>(initial.defaultIndex)
  const set = (next: Record<string, unknown>) => Object.assign(props, next)
  const app = createScenarioApp(set)
  Object.assign(window, { scenarioApp: app, set })
</script>

<button id="before" type="button">Before</button>
{#if props.mounted !== false}
  <div data-carousel-box="" dir={props.boxDir || undefined} style:width={`${props.width ?? 400}px`}>
    <Carousel
      label="Places"
      defaultIndex={props.defaultIndex}
      loop={props.loop ?? true}
      showStepButtons={props.showStepButtons ?? true}
      items={props.slides ?? ["One", "Two", "Three"]}
      bind:index={() => (controlled ? props.index : ownIndex), (next) => { if (!controlled) ownIndex = next }}
      onIndexChange={(value) => app.change("index", value)}
    >
      {#snippet children(name, i)}
        <div class="flex h-48 flex-col items-center justify-center gap-sm bg-background-raised p-md">
          <span>{name}</span>
          <button type="button" id={`slide-${i}-btn`} onclick={() => app.change("slideAction", i)}>Action {name}</button>
          {#if i === 0}<input id="slide-0-input" aria-label="Slide 1 note" value="abc" />{/if}
        </div>
      {/snippet}
    </Carousel>
  </div>
{/if}
<button id="after" type="button">After</button>
