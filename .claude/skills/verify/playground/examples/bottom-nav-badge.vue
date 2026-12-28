<script setup lang="ts">
import {
  IconBell,
  IconBellFilled,
  IconHome,
  IconHomeFilled,
  IconSearch,
  IconSearchFilled,
  IconUser,
  IconUserFilled,
} from "@tabler/icons-vue"
import {
  BottomNav,
  BottomNavItem,
} from "@/registry/werewolf/vue/ui/bottom-nav"

const ICONS = [
  { label: "Home", icon: IconHome, activeIcon: IconHomeFilled },
  { label: "Alerts", icon: IconBell, activeIcon: IconBellFilled },
  { label: "Search", icon: IconSearch, activeIcon: IconSearchFilled },
  { label: "People", icon: IconUser, activeIcon: IconUserFilled },
  { label: "Archive", icon: IconBell, activeIcon: IconBellFilled },
]

const BARS: {
  name: string
  selected: number
  labels?: boolean
  marks: (number | "dot")[]
}[] = [
  { name: "counts", selected: 0, marks: [1, 18, 999, "dot"] },
  { name: "selected", selected: 1, marks: [999, 18, 1, "dot"] },
  {
    name: "icons only",
    selected: 1,
    labels: false,
    marks: [1, 18, 999, "dot"],
  },
  { name: "five", selected: 4, marks: [18, 999, 18, 999, 999] },
]
</script>

<template>
  <div class="flex flex-col gap-md bg-background-page py-md">
    <BottomNav
      v-for="bar in BARS"
      :key="bar.name"
      :label="bar.name"
      class="relative"
      :value="`#${bar.selected}`"
      :show-labels="bar.labels ?? true"
    >
      <BottomNavItem
        v-for="(mark, at) in bar.marks"
        :key="at"
        :href="`#${at}`"
        :label="ICONS[at].label"
        :count="mark === 'dot' ? undefined : mark"
        :dot="mark === 'dot'"
      >
        <template #icon><component :is="ICONS[at].icon" :size="20" /></template>
        <template #activeIcon
          ><component :is="ICONS[at].activeIcon" :size="20"
        /></template>
      </BottomNavItem>
    </BottomNav>
    <BottomNav
      v-for="count in [18, 999]"
      :key="count"
      :label="`one ${count}`"
      class="relative [&_ul]:size-16"
      value="#1"
      :show-labels="false"
    >
      <BottomNavItem href="#0" label="Alerts" :count="count">
        <template #icon><IconBell :size="20" /></template>
        <template #active-icon><IconBellFilled :size="20" /></template>
      </BottomNavItem>
    </BottomNav>
  </div>
</template>
