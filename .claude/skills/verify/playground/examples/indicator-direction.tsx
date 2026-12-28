import { IconHome } from "@tabler/icons-react";
import { BottomNav, BottomNavItem } from "@/registry/werewolf/ui/bottom-nav";
import { Navbar, NavbarLink, NavbarLinks } from "@/registry/werewolf/ui/navbar";
import {
  Sidebar,
  SidebarContent,
  SidebarItem,
  SidebarProvider,
  SidebarSection,
} from "@/registry/werewolf/ui/sidebar";
import { Tabs, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/registry/werewolf/ui/toggle-group";

const PAGES = ["Home", "Inbox", "Reports", "Team"];
const TABS = [
  { variant: "underline", orientation: "horizontal" },
  { variant: "segmented", orientation: "horizontal" },
  { variant: "underline", orientation: "vertical" },
] as const;

export default function Scene() {
  return (
    <div className="flex flex-col items-start gap-lg">
      <Navbar label="Main" className="w-full">
        <NavbarLinks>
          {PAGES.map((page) => (
            <NavbarLink key={page} href={`#${page}`} active={page === "Inbox"}>
              {page}
            </NavbarLink>
          ))}
        </NavbarLinks>
      </Navbar>
      {TABS.map(({ variant, orientation }) => (
        <Tabs
          key={`${variant}-${orientation}`}
          defaultValue="Inbox"
          orientation={orientation}
        >
          <TabsList variant={variant}>
            {PAGES.map((page) => (
              <TabsTrigger key={page} value={page}>
                {page}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      ))}
      <ToggleGroup type="single" defaultValue="Inbox">
        {PAGES.map((page) => (
          <ToggleGroupItem key={page} value={page}>
            {page}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <SidebarProvider>
        <div className="flex h-64">
          <Sidebar>
            <SidebarContent>
              <SidebarSection label="Pages">
                {PAGES.map((page) => (
                  <SidebarItem
                    key={page}
                    href={`#${page}`}
                    active={page === "Inbox"}
                  >
                    {page}
                  </SidebarItem>
                ))}
              </SidebarSection>
            </SidebarContent>
          </Sidebar>
        </div>
      </SidebarProvider>
      <BottomNav label="Pages" className="relative md:block" value="#Inbox">
        {PAGES.map((page) => (
          <BottomNavItem
            key={page}
            href={`#${page}`}
            label={page}
            icon={<IconHome size={20} />}
          />
        ))}
      </BottomNav>
    </div>
  );
}
