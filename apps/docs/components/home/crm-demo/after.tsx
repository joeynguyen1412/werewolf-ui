"use client"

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
  IconLayoutColumns,
  IconMail,
  IconMessage,
  IconPlus,
  IconRoute,
  IconSearch,
  IconSettings,
  IconStarFilled,
  IconTrash,
  IconUpload,
  IconUser,
  IconUserPlus,
  IconUsers,
  IconUsersGroup,
  IconWorld,
} from "@tabler/icons-react"

import type * as React from "react"

import type { Lang } from "@/lib/i18n"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Badge, type BadgeProps } from "@/registry/werewolf/ui/badge"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/registry/werewolf/ui/breadcrumb"
import { Button } from "@/registry/werewolf/ui/button"
import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import { Input } from "@/registry/werewolf/ui/input"
import { Pagination } from "@/registry/werewolf/ui/pagination"
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarInset, SidebarItem, SidebarProvider, SidebarSection } from "@/registry/werewolf/ui/sidebar"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/werewolf/ui/table"
import { CRM_CONTACTS, CRM_TOTAL, CRM_USER, crmCopy, type CrmCopy, type CrmListKey, type LeadStatus, type LeadType } from "./data"

// The "after" side of the homepage comparison: the sample CRM contact list built only from Werewolf components and
// tokens. Layout follows the inset app layout (DESIGN.md 9.4) on a sunken canvas: an icon rail for the app, a list
// panel for the contact views, and one raised page surface for the table. Drawn on the fixed CRM canvas; wrap it in
// CrmFrame to fit a column. Both sidebars are forced visible (flex) because the canvas is always desktop sized, even
// when the frame is scaled down on a phone.

const TYPE_VARIANT: Record<LeadType, BadgeProps["variant"]> = {
  customer: "green",
  investor: "purple",
  lead: "blue",
  analyst: "orange",
}

const STATUS_VARIANT: Record<LeadStatus, BadgeProps["variant"]> = {
  contacted: "default",
  qualified: "info",
  proposal: "warning",
  lead: "default",
  demo: "success",
}

const LIST_ICONS: Record<CrmListKey, React.ReactNode> = {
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

const canvasSidebar = "flex bg-background-sunken [--ring-offset-color:var(--color-background-sunken)]"

function AppRail({ copy }: { copy: CrmCopy }) {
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
      <Sidebar inset className={canvasSidebar}>
        <SidebarHeader className="items-center p-sm">
          <span
            aria-hidden="true"
            className="flex size-element-md items-center justify-center rounded-element bg-accent text-sm font-medium text-text-on-accent"
          >
            K
          </span>
        </SidebarHeader>
        <SidebarContent label={copy.app}>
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

function ListPanel({ copy }: { copy: CrmCopy }) {
  const lists = Object.keys(copy.lists) as CrmListKey[]
  return (
    <SidebarProvider collapsible="none">
      <Sidebar inset className={canvasSidebar}>
        <SidebarHeader className="pb-0">
          <p className="px-sm text-md font-medium text-text-primary">{copy.listsTitle}</p>
        </SidebarHeader>
        <SidebarContent label={copy.listsTitle} className="gap-md">
          <SidebarSection>
            {lists.map((key) => (
              <SidebarItem
                key={key}
                leadingIcon={LIST_ICONS[key]}
                leadingIconOn={key === "recentlyViewed" ? <IconEyeFilled size={16} /> : undefined}
                active={key === copy.current}
                count={key === copy.current ? CRM_TOTAL : undefined}
              >
                {copy.lists[key]}
              </SidebarItem>
            ))}
          </SidebarSection>
          <SidebarSection label={copy.workflowsTitle}>
            {copy.workflows.map((name) => (
              <SidebarItem key={name} leadingIcon={<IconRoute size={16} />}>
                {name}
              </SidebarItem>
            ))}
          </SidebarSection>
          <SidebarSection label={copy.segmentsTitle}>
            {copy.segments.map((name) => (
              <SidebarItem key={name} leadingIcon={<IconFilter size={16} />}>
                {name}
              </SidebarItem>
            ))}
            <SidebarItem leadingIcon={<IconPlus size={16} />}>{copy.addSegment}</SidebarItem>
          </SidebarSection>
          <SidebarSection label={copy.tagsTitle}>
            {copy.tags.map((name) => (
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

function TopBar({ copy }: { copy: CrmCopy }) {
  return (
    <div className="flex items-center gap-sm">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="#">{copy.breadcrumb}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{copy.lists[copy.current]}</BreadcrumbPage>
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
  )
}

function Owner({ name, copy }: { name: string | null; copy: CrmCopy }) {
  if (!name) {
    return (
      <span className="flex items-center gap-sm text-text-tertiary">
        <Avatar alt="" size="sm" color="gray">
          <IconUser size={12} />
        </Avatar>
        {copy.unassigned}
      </span>
    )
  }
  return (
    <span className="flex items-center gap-sm">
      <Avatar alt="" name={name} size="sm" />
      {name}
    </span>
  )
}

function ContactsTable({ copy }: { copy: CrmCopy }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead fit>
            <Checkbox aria-label={copy.selectAll} />
          </TableHead>
          <TableHead>{copy.columns.name}</TableHead>
          <TableHead>{copy.columns.type}</TableHead>
          <TableHead>{copy.columns.status}</TableHead>
          <TableHead>{copy.columns.owner}</TableHead>
          <TableHead>{copy.columns.privacy}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {CRM_CONTACTS.map((contact, index) => (
          <TableRow key={contact.name}>
            <TableCell fit>
              <Checkbox aria-label={copy.selectRow(contact.name)} defaultChecked={index === 1} />
            </TableCell>
            <TableCell>
              <span className="flex items-center gap-sm">
                <Avatar alt="" name={contact.name} shape="square" size="md" />
                <span className="flex min-w-0 flex-col">
                  <span className="flex items-center gap-xs font-medium">
                    <span className="truncate">{contact.name}</span>
                    {contact.important && (
                      <IconStarFilled size={12} aria-label={copy.important} className="shrink-0 fill-warning stroke-warning" />
                    )}
                  </span>
                  <span className="truncate text-xs text-text-secondary">{contact.domain ?? copy.noDomain}</span>
                </span>
              </span>
            </TableCell>
            <TableCell>
              <Badge variant={TYPE_VARIANT[contact.type]} size="sm">
                {copy.types[contact.type]}
              </Badge>
            </TableCell>
            <TableCell>
              <Badge variant={STATUS_VARIANT[contact.status]} size="sm" dot>
                {copy.statuses[contact.status]}
              </Badge>
            </TableCell>
            <TableCell>
              <Owner name={contact.owner} copy={copy} />
            </TableCell>
            <TableCell>
              <span className="flex items-center gap-xs text-text-secondary">
                <IconWorld size={16} aria-hidden="true" className="text-icon-secondary" />
                {copy.sharedWithEveryone}
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function CrmAfterScreen({ lang }: { lang: Lang }) {
  const copy = crmCopy(lang)
  return (
    <div data-slot="crm-after" className="flex size-full bg-background-sunken font-sans text-text-primary">
      <AppRail copy={copy} />
      <ListPanel copy={copy} />
      <SidebarInset className="m-sm ms-0 gap-md overflow-hidden rounded-page border border-border bg-background-page p-lg [--ring-offset-color:var(--color-background-page)]">
        <TopBar copy={copy} />
        <div className="flex items-center gap-md">
          <h1 className="text-heading-2">{copy.lists[copy.current]}</h1>
          <Badge>{CRM_TOTAL}</Badge>
          <div className="ms-auto flex items-center gap-sm">
            <Button variant="secondary" size="md">
              <IconUpload size={16} />
              {copy.import}
            </Button>
            <Button variant="secondary" size="md">
              <IconBuildingPlus size={16} />
              {copy.addCompany}
            </Button>
            <Button variant="solid" size="md">
              <IconUserPlus size={16} />
              {copy.addPerson}
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-sm">
          <Button variant="secondary" size="sm">
            <IconFilter size={16} />
            {copy.segmentSearch}
          </Button>
          <Button variant="ghost" size="sm" className="ms-auto">
            <IconLayoutColumns size={16} />
            {copy.configureTable}
          </Button>
        </div>
        <ContactsTable copy={copy} />
        <div className="mt-auto flex items-center gap-md">
          <p className="text-sm text-text-secondary tabular-nums">{copy.showing(CRM_CONTACTS.length, CRM_TOTAL)}</p>
          <Pagination page={1} pageCount={3} className="ms-auto" />
        </div>
      </SidebarInset>
    </div>
  )
}
