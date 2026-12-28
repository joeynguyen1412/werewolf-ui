<script setup lang="ts">
import { IconHome } from "@tabler/icons-vue";
import {
  BottomNav,
  BottomNavItem,
} from "@/registry/werewolf/vue/ui/bottom-nav";
import {
  Navbar,
  NavbarLink,
  NavbarLinks,
} from "@/registry/werewolf/vue/ui/navbar";
import {
  Sidebar,
  SidebarContent,
  SidebarItem,
  SidebarProvider,
  SidebarSection,
} from "@/registry/werewolf/vue/ui/sidebar";
import { Tabs, TabsList, TabsTrigger } from "@/registry/werewolf/vue/ui/tabs";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/registry/werewolf/vue/ui/toggle-group";

const PAGES = ["Home", "Inbox", "Reports", "Team"];
const TABS = [
  { variant: "underline", orientation: "horizontal" },
  { variant: "segmented", orientation: "horizontal" },
  { variant: "underline", orientation: "vertical" },
] as const;
</script>

<template>
  <div class="flex flex-col items-start gap-lg">
    <Navbar label="Main" class="w-full">
      <NavbarLinks>
        <NavbarLink
          v-for="page in PAGES"
          :key="page"
          :href="`#${page}`"
          :active="page === 'Inbox'"
          >{{ page }}</NavbarLink
        >
      </NavbarLinks>
    </Navbar>
    <Tabs
      v-for="{ variant, orientation } in TABS"
      :key="`${variant}-${orientation}`"
      default-value="Inbox"
      :orientation="orientation"
    >
      <TabsList :variant="variant">
        <TabsTrigger v-for="page in PAGES" :key="page" :value="page">{{
          page
        }}</TabsTrigger>
      </TabsList>
    </Tabs>
    <ToggleGroup type="single" default-value="Inbox">
      <ToggleGroupItem v-for="page in PAGES" :key="page" :value="page">{{
        page
      }}</ToggleGroupItem>
    </ToggleGroup>
    <SidebarProvider>
      <div class="flex h-64">
        <Sidebar>
          <SidebarContent>
            <SidebarSection label="Pages">
              <SidebarItem
                v-for="page in PAGES"
                :key="page"
                :href="`#${page}`"
                :active="page === 'Inbox'"
                >{{ page }}</SidebarItem
              >
            </SidebarSection>
          </SidebarContent>
        </Sidebar>
      </div>
    </SidebarProvider>
    <BottomNav label="Pages" class="relative md:block" value="#Inbox">
      <BottomNavItem
        v-for="page in PAGES"
        :key="page"
        :href="`#${page}`"
        :label="page"
      >
        <template #icon><IconHome :size="20" /></template>
      </BottomNavItem>
    </BottomNav>
  </div>
</template>
