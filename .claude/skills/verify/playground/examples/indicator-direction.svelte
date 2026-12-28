<script lang="ts">
  import IconHome from "@tabler/icons-svelte-runes/icons/home"
  import { BottomNav, BottomNavItem } from "@/registry/werewolf/svelte/ui/bottom-nav"
  import { Navbar, NavbarLink, NavbarLinks } from "@/registry/werewolf/svelte/ui/navbar"
  import { Sidebar, SidebarContent, SidebarItem, SidebarProvider, SidebarSection } from "@/registry/werewolf/svelte/ui/sidebar"
  import { Tabs, TabsList, TabsTrigger } from "@/registry/werewolf/svelte/ui/tabs"
  import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/svelte/ui/toggle-group"

  const PAGES = ["Home", "Inbox", "Reports", "Team"]
  const TABS = [
    { variant: "underline", orientation: "horizontal" },
    { variant: "segmented", orientation: "horizontal" },
    { variant: "underline", orientation: "vertical" },
  ] as const
</script>

<div class="flex flex-col items-start gap-lg">
  <Navbar label="Main" class="w-full">
    <NavbarLinks>
      {#each PAGES as page (page)}
        <NavbarLink href={`#${page}`} active={page === "Inbox"}>{page}</NavbarLink>
      {/each}
    </NavbarLinks>
  </Navbar>
  {#each TABS as { variant, orientation } (`${variant}-${orientation}`)}
    <Tabs defaultValue="Inbox" {orientation}>
      <TabsList {variant}>
        {#each PAGES as page (page)}
          <TabsTrigger value={page}>{page}</TabsTrigger>
        {/each}
      </TabsList>
    </Tabs>
  {/each}
  <ToggleGroup type="single" defaultValue="Inbox">
    {#each PAGES as page (page)}
      <ToggleGroupItem value={page}>{page}</ToggleGroupItem>
    {/each}
  </ToggleGroup>
  <SidebarProvider>
    <div class="flex h-64">
      <Sidebar>
        <SidebarContent>
          <SidebarSection label="Pages">
            {#each PAGES as page (page)}
              <SidebarItem href={`#${page}`} active={page === "Inbox"}>{page}</SidebarItem>
            {/each}
          </SidebarSection>
        </SidebarContent>
      </Sidebar>
    </div>
  </SidebarProvider>
  <BottomNav label="Pages" class="relative md:block" value="#Inbox">
    {#each PAGES as page (page)}
      <BottomNavItem href={`#${page}`} label={page}>
        {#snippet icon()}<IconHome size={20} />{/snippet}
      </BottomNavItem>
    {/each}
  </BottomNav>
</div>
