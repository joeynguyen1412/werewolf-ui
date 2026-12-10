"use client"

import * as React from "react"
import {
  IconBell,
  IconBuilding,
  IconBuildingPlus,
  IconCalendarEvent,
  IconChartLine,
  IconChecklist,
  IconCirclePlus,
  IconClock,
  IconCurrencyDollar,
  IconEye,
  IconEyeFilled,
  IconFilter,
  IconFlag,
  IconHash,
  IconMail,
  IconMessage,
  IconPlus,
  IconRoute,
  IconSearch,
  IconSettings,
  IconTrash,
  IconUpload,
  IconUser,
  IconUserPlus,
  IconUsers,
  IconUsersGroup,
} from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/registry/werewolf/ui/breadcrumb"
import { Button } from "@/registry/werewolf/ui/button"
import { Input } from "@/registry/werewolf/ui/input"
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarInset, SidebarItem, SidebarProvider, SidebarSection } from "@/registry/werewolf/ui/sidebar"
import type { HomeCopy } from "@/lib/docs/home"
import { CRM_TOTAL, CRM_USER, type DashboardBlockId } from "./data"

type Copy = HomeCopy["dashboard"]
type ListKey = keyof Copy["lists"]["items"]

/** The list on screen. */
const CURRENT: ListKey = "recentlyViewed"

const LIST_ICONS: Record<ListKey, React.ReactNode> = {
  all: <IconUsersGroup size={16} />,
  people: <IconUser size={16} />,
  companies: <IconBuilding size={16} />,
  important: <IconFlag size={16} />,
  recentlyViewed: <IconEye size={16} />,
  recentlyAdded: <IconCirclePlus size={16} />,
  recentlyContacted: <IconMessage size={16} />,
  stayInTouch: <IconClock size={16} />,
  removed: <IconTrash size={16} />,
}

/**
 * Where each block sits on the page: the numbers on top, four small cards under them, and the contacts across the
 * bottom (Joey, 2026-11-01). Sections are `gap-xl` apart, as on the CRM page (DESIGN.md 9.4); the four small
 * cards sit closer, `gap-md` (Joey, 2026-11-01).
 */
export const DASHBOARD_GRID: React.CSSProperties = {
  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  gridTemplateRows: "minmax(0, 0.62fr) minmax(0, 1fr) minmax(0, 1.55fr)",
  gridTemplateAreas: '"stats stats stats stats" "pipeline types owners followups" "contacts contacts contacts contacts"',
}

export const gridArea = (id: DashboardBlockId): React.CSSProperties => ({ gridArea: id })

const canvasSidebar = "flex bg-background-sunken [--ring-offset-color:var(--color-background-sunken)]"

export function AppRail({ copy, inset = true }: { copy: Copy; inset?: boolean }) {
  const items = [
    { key: "today", icon: <IconCalendarEvent size={20} /> },
    { key: "contacts", icon: <IconUsers size={20} /> },
    { key: "workflows", icon: <IconRoute size={20} /> },
    { key: "messages", icon: <IconMail size={20} /> },
    { key: "activities", icon: <IconChecklist size={20} /> },
    { key: "deals", icon: <IconCurrencyDollar size={20} /> },
    { key: "reports", icon: <IconChartLine size={20} /> },
  ] as const
  return (
    <SidebarProvider collapsible="icon" defaultCollapsed>
      <Sidebar inset={inset} className={inset ? canvasSidebar : "flex"}>
        <SidebarHeader className="items-center p-sm">
          <span
            aria-hidden="true"
            className="flex size-element-md items-center justify-center rounded-element bg-accent text-sm font-medium text-text-on-accent"
          >
            {copy.workspace.charAt(0)}
          </span>
        </SidebarHeader>
        <SidebarContent label={copy.workspace}>
          <SidebarSection>
            {items.map((item) => (
              <SidebarItem key={item.key} leadingIcon={item.icon} active={item.key === "contacts"}>
                {copy.nav[item.key]}
              </SidebarItem>
            ))}
          </SidebarSection>
        </SidebarContent>
        <SidebarFooter className="items-center">
          <SidebarItem leadingIcon={<IconSettings size={20} />}>{copy.nav.settings}</SidebarItem>
          <Avatar alt={CRM_USER} name={CRM_USER} size="md" />
        </SidebarFooter>
      </Sidebar>
    </SidebarProvider>
  )
}

/** The contact list column, as on the first CRM screen (Joey, 2026-11-01: keep it whole). */
function ListPanel({ copy }: { copy: Copy }) {
  const lists = Object.keys(copy.lists.items) as ListKey[]
  return (
    <SidebarProvider collapsible="none">
      <Sidebar inset className={canvasSidebar}>
        <SidebarHeader className="pb-0">
          <p className="px-sm text-md font-medium text-text-primary">{copy.lists.title}</p>
        </SidebarHeader>
        <SidebarContent label={copy.lists.title} className="gap-md">
          <SidebarSection>
            {lists.map((key) => (
              <SidebarItem
                key={key}
                leadingIcon={LIST_ICONS[key]}
                leadingIconOn={key === "recentlyViewed" ? <IconEyeFilled size={16} /> : undefined}
                active={key === CURRENT}
                count={key === CURRENT ? CRM_TOTAL : undefined}
              >
                {copy.lists.items[key]}
              </SidebarItem>
            ))}
          </SidebarSection>
          <SidebarSection label={copy.workflows.title}>
            {copy.workflows.items.map((name) => (
              <SidebarItem key={name} leadingIcon={<IconRoute size={16} />}>
                {name}
              </SidebarItem>
            ))}
          </SidebarSection>
          <SidebarSection label={copy.segments.title}>
            {copy.segments.items.map((name) => (
              <SidebarItem key={name} leadingIcon={<IconFilter size={16} />}>
                {name}
              </SidebarItem>
            ))}
            <SidebarItem leadingIcon={<IconPlus size={16} />}>{copy.segments.add}</SidebarItem>
          </SidebarSection>
          <SidebarSection label={copy.tags.title}>
            {copy.tags.items.map((name) => (
              <SidebarItem key={name} leadingIcon={<IconHash size={16} />}>
                {name}
              </SidebarItem>
            ))}
          </SidebarSection>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  )
}

function PageHeader({ copy }: { copy: Copy }) {
  const title = copy.lists.items[CURRENT]
  return (
    <header className="flex shrink-0 flex-col gap-lg">
      <div className="flex items-center gap-sm">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#">{copy.breadcrumb}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <Input
          size="sm"
          type="search"
          aria-label={copy.search}
          placeholder={copy.search}
          leadingIcon={<IconSearch size={16} />}
          className="ms-auto w-64"
        />
        <Button variant="ghost" size="sm" iconOnly aria-label={copy.notifications}>
          <IconBell size={16} />
        </Button>
      </div>
      <div className="flex items-center gap-sm">
        {/* A picture of a page: its title is not one of the homepage's headings. */}
        <p className="text-heading-2">{title}</p>
        <Badge>{CRM_TOTAL}</Badge>
        <div className="ms-auto flex items-center gap-sm">
          <Button variant="secondary" size="md">
            <IconUpload size={16} />
            {copy.actions.import}
          </Button>
          <Button variant="secondary" size="md">
            <IconBuildingPlus size={16} />
            {copy.actions.addCompany}
          </Button>
          <Button variant="solid" size="md" data-pin-target="after-3" data-pin-at="end">
            <IconUserPlus size={16} />
            {copy.actions.addPerson}
          </Button>
        </div>
      </div>
    </header>
  )
}

/**
 * The CRM app frame around the six blocks, in the inset app layout (DESIGN.md 9.4) on a sunken canvas: an icon rail,
 * the contact list column, and one inset page surface with the title and actions over the blocks. Both sidebars are
 * forced visible (flex) because the canvas is always desktop sized. Decorative: the homepage draws it as a picture
 * of a screen.
 */
export function DashboardShell({
  copy,
  className,
  style,
  decorative,
  children,
  ref,
}: {
  copy: Copy
  className?: string
  /** Hide it from screen readers and the tab order, for a frame that is only ever a picture. */
  decorative?: boolean
  style?: React.CSSProperties
  children: React.ReactNode
  ref?: React.Ref<HTMLDivElement>
}) {
  return (
    <div
      ref={ref}
      data-slot="dashboard-shell"
      aria-hidden={decorative || undefined}
      inert={decorative || undefined}
      style={style}
      className={cn(
        "flex overflow-clip rounded-page border border-border bg-background-sunken font-sans text-text-primary",
        className,
      )}
    >
      <AppRail copy={copy} />
      <ListPanel copy={copy} />
      <SidebarInset
        data-slot="dashboard-panel"
        className={cn(
          "m-sm ms-0 gap-xl overflow-hidden rounded-page border border-border bg-background-page p-2xl md:ms-0",
          "[--ring-offset-color:var(--color-background-page)]",
        )}
      >
        <PageHeader copy={copy} />
        {children}
      </SidebarInset>
    </div>
  )
}
