<script lang="ts">
  import IconBell from "@tabler/icons-svelte-runes/icons/bell"
  import IconBellFilled from "@tabler/icons-svelte-runes/icons/bell-filled"
  import IconHome from "@tabler/icons-svelte-runes/icons/home"
  import IconHomeFilled from "@tabler/icons-svelte-runes/icons/home-filled"
  import IconSearch from "@tabler/icons-svelte-runes/icons/search"
  import IconSearchFilled from "@tabler/icons-svelte-runes/icons/search-filled"
  import IconUser from "@tabler/icons-svelte-runes/icons/user"
  import IconUserFilled from "@tabler/icons-svelte-runes/icons/user-filled"
  import { BottomNav, BottomNavItem } from "@/registry/werewolf/svelte/ui/bottom-nav"

  const ICONS = [
    { label: "Home", icon: IconHome, activeIcon: IconHomeFilled },
    { label: "Alerts", icon: IconBell, activeIcon: IconBellFilled },
    { label: "Search", icon: IconSearch, activeIcon: IconSearchFilled },
    { label: "People", icon: IconUser, activeIcon: IconUserFilled },
    { label: "Archive", icon: IconBell, activeIcon: IconBellFilled },
  ]

  const BARS: { name: string; selected: number; labels?: boolean; marks: (number | "dot")[] }[] = [
    { name: "counts", selected: 0, marks: [1, 18, 999, "dot"] },
    { name: "selected", selected: 1, marks: [999, 18, 1, "dot"] },
    { name: "icons only", selected: 1, labels: false, marks: [1, 18, 999, "dot"] },
    { name: "five", selected: 4, marks: [18, 999, 18, 999, 999] },
  ]
</script>

{#snippet item(at: number, href: string, mark: number | "dot")}
  {@const { label, icon: Icon, activeIcon: ActiveIcon } = ICONS[at]}
  <BottomNavItem {href} {label} count={mark === "dot" ? undefined : mark} dot={mark === "dot"}>
    {#snippet icon()}<Icon size={20} />{/snippet}
    {#snippet activeIcon()}<ActiveIcon size={20} />{/snippet}
  </BottomNavItem>
{/snippet}

<div class="flex flex-col gap-md bg-background-page py-md">
  {#each BARS as bar (bar.name)}
    <BottomNav label={bar.name} class="relative" value={`#${bar.selected}`} showLabels={bar.labels ?? true}>
      {#each bar.marks as mark, at (at)}
        {@render item(at, `#${at}`, mark)}
      {/each}
    </BottomNav>
  {/each}
  {#each [18, 999] as count (count)}
    <BottomNav label={`one ${count}`} class="relative [&_ul]:size-16" value="#1" showLabels={false}>
      {@render item(1, "#0", count)}
    </BottomNav>
  {/each}
</div>
