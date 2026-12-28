<script lang="ts">
  import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/svelte/ui/radio-group"
  import { Tabs, TabsList, TabsTrigger } from "@/registry/werewolf/svelte/ui/tabs"
  import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/svelte/ui/toggle-group"

  const ITEMS = ["One", "Two", "Three"]
  const TABS = [{ id: "tabs" }, { id: "segmented", variant: "segmented" }, { id: "tabs-ltr", dir: "ltr" }, { id: "tabs-rtl", dir: "rtl" }] as const
  const GROUPS = [
    { id: "group", type: "single" },
    { id: "multiple", type: "multiple" },
    { id: "group-ltr", type: "single", dir: "ltr" },
    { id: "group-rtl", type: "single", dir: "rtl" },
  ] as const

  const mounted = (window as { scenarioProps?: { dir?: string } }).scenarioProps?.dir
  if (mounted) document.documentElement.dir = mounted
</script>

<div class="flex flex-col items-start gap-lg">
  <RadioGroup data-testid="radio" aria-label="Choice" orientation="horizontal">
    {#each ITEMS as item}<RadioGroupItem value={item} label={item} />{/each}
  </RadioGroup>
  {#each TABS as row (row.id)}
    <div data-testid={row.id}>
      <Tabs defaultValue="One" dir={"dir" in row ? row.dir : undefined}>
        <TabsList variant={"variant" in row ? row.variant : undefined} aria-label={row.id}>
          {#each ITEMS as item (item)}
            <TabsTrigger value={item}>{item}</TabsTrigger>
          {/each}
        </TabsList>
      </Tabs>
    </div>
  {/each}
  {#each GROUPS as row (row.id)}
    <div data-testid={row.id}>
      <ToggleGroup type={row.type} defaultValue={row.type === "single" ? "One" : undefined} dir={"dir" in row ? row.dir : undefined} aria-label={row.id}>
        {#each ITEMS as item (item)}
          <ToggleGroupItem value={item}>{item}</ToggleGroupItem>
        {/each}
      </ToggleGroup>
    </div>
  {/each}
</div>
