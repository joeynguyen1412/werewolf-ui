<script lang="ts">
  import { List, ListItem } from "@/registry/werewolf/svelte/ui/list"

  const act = () => {}
  const trailing = [
    { label: "Archive", onPress: act },
    { label: "Delete", tone: "danger" as const, onPress: act },
  ]
  const leading = [{ label: "Pin", onPress: act }]
</script>

<div class="flex flex-col gap-md bg-background-page p-md">
  {#each ["grouped", "cards"] as const as variant (variant)}
    <List {variant} label={variant}>
      <ListItem title={`${variant} trailing`} supporting="A second line" trailingActions={trailing} onPress={act} />
      <ListItem title={`${variant} leading`} leadingActions={leading} onPress={act} />
      <ListItem title={`${variant} both`} leadingActions={leading} trailingActions={trailing} onPress={act} />
    </List>
  {/each}
</div>
