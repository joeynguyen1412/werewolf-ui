<script lang="ts">
  import { Combobox, ComboboxItem } from "@/registry/werewolf/svelte/ui/combobox"
  import story from "../../../../../apps/docs/components/home/interaction-shots/story.json"
</script>

<div id="shot" style="width: {story.width}px; margin: {story.padding}px">
  <Combobox aria-label="City" emptyText="No city found.">
    {#each story.items as item (item.value)}
      <ComboboxItem value={item.value}>{item.label}</ComboboxItem>
    {/each}
  </Combobox>
</div>
