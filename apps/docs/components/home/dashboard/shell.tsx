import * as React from "react"
import {
  IconBell,
  IconBuilding,
  IconBuildingPlus,
  IconCalendarEvent,
  IconChartLine,
  IconChecklist,
  IconChevronRight,
  IconCirclePlus,
  IconClock,
  IconCurrencyDollar,
  IconEyeFilled,
  IconFlag,
  IconMail,
  IconRoute,
  IconSearch,
  IconSettings,
  IconUpload,
  IconUser,
  IconUserPlus,
  IconUsers,
  IconUsersGroup,
} from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import type { HomeCopy } from "@/lib/docs/home"
import { CRM_TOTAL, CRM_USER, type DashboardBlockId } from "./data"

type Copy = HomeCopy["dashboard"]
type ListKey = keyof Copy["lists"]["items"]

const RAIL = [IconCalendarEvent, IconUsers, IconRoute, IconMail, IconChecklist, IconCurrencyDollar, IconChartLine]
/** The rail's current app: Contacts. */
const RAIL_ACTIVE = 1

const LIST_ICONS: Record<ListKey, typeof IconUser> = {
  all: IconUsersGroup,
  people: IconUser,
  companies: IconBuilding,
  important: IconFlag,
  recentlyViewed: IconEyeFilled,
  recentlyAdded: IconCirclePlus,
  stayInTouch: IconClock,
}
const CURRENT: ListKey = "recentlyViewed"

/**
 * Where each block sits on the whole screen: the numbers on top, four small cards under them, and the contacts
 * table across the bottom (Joey, 2026-11-01).
 */
export const DASHBOARD_GRID: React.CSSProperties = {
  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  gridTemplateRows: "minmax(0, 0.9fr) minmax(0, 1.45fr) minmax(0, 2.15fr)",
  gridTemplateAreas: '"stats stats stats stats" "pipeline types owners followups" "contacts contacts contacts contacts"',
}

export const gridArea = (id: DashboardBlockId): React.CSSProperties => ({ gridArea: id })

/**
 * The CRM app frame around the six blocks, in the site's own layout: an icon rail and the contact lists sit on the
 * gray canvas, and the page floats on it as one rounded panel, with its title and actions over the blocks.
 * Decorative: the homepage draws it as a picture of a screen.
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
  const title = copy.lists.items[CURRENT]
  return (
    <div
      ref={ref}
      data-slot="dashboard-shell"
      aria-hidden={decorative || undefined}
      inert={decorative || undefined}
      style={style}
      className={cn(
        "flex overflow-clip rounded-page border border-border bg-background-sunken text-text-primary",
        className,
      )}
    >
      <nav className="flex w-16 shrink-0 flex-col items-center gap-2xs py-md">
        <span className="mb-md flex size-element-md items-center justify-center rounded-element bg-accent text-sm font-medium text-text-on-accent">
          {copy.workspace.charAt(0)}
        </span>
        {RAIL.map((Icon, index) => (
          <span
            key={index}
            className={cn(
              "flex size-element-md items-center justify-center rounded-element",
              index === RAIL_ACTIVE ? "bg-background-raised shadow-low" : "",
            )}
          >
            <Icon size={18} aria-hidden="true" className={index === RAIL_ACTIVE ? "text-icon-primary" : "text-icon-secondary"} />
          </span>
        ))}
        <span className="mt-auto flex size-element-md items-center justify-center">
          <IconSettings size={18} aria-hidden="true" className="text-icon-secondary" />
        </span>
        <Avatar size="sm" alt="" name={CRM_USER} />
      </nav>
      <div className="flex w-52 shrink-0 flex-col gap-2xs py-md pe-md">
        <p className="mb-sm px-sm text-md font-medium">{copy.lists.title}</p>
        {(Object.keys(copy.lists.items) as ListKey[]).map((key) => {
          const Icon = LIST_ICONS[key]
          const on = key === CURRENT
          return (
            <span
              key={key}
              className={cn(
                "flex h-element-md items-center gap-sm rounded-element px-sm text-sm",
                on ? "bg-background-raised text-text-primary shadow-low" : "text-text-secondary",
              )}
            >
              <Icon size={16} aria-hidden="true" className={on ? "text-icon-primary" : "text-icon-secondary"} />
              <span className="min-w-0 flex-1 truncate">{copy.lists.items[key]}</span>
              {on ? <span className="text-xs text-text-tertiary tabular-nums">{CRM_TOTAL}</span> : null}
            </span>
          )
        })}
      </div>
      <div
        data-slot="dashboard-panel"
        className="my-sm me-sm flex min-w-0 flex-1 flex-col rounded-page border border-border bg-background-page shadow-low [--ring-offset-color:var(--color-background-page)]"
      >
        <header className="flex shrink-0 flex-col gap-md px-xl pt-lg">
          <div className="flex items-center gap-md">
            <span className="flex flex-1 items-center gap-xs text-sm text-text-secondary">
              {copy.breadcrumb}
              <IconChevronRight size={14} aria-hidden="true" className="text-icon-secondary rtl:rotate-180" />
              <span className="text-text-primary">{title}</span>
            </span>
            <span className="flex h-element-sm w-56 items-center gap-sm rounded-element border border-border bg-background-surface px-sm text-sm text-text-tertiary">
              <IconSearch size={16} aria-hidden="true" className="text-icon-secondary" />
              {copy.search}
            </span>
            <IconBell size={16} aria-hidden="true" className="text-icon-secondary" />
          </div>
          <div className="flex items-center gap-sm">
            <h3 className="text-heading-3">{title}</h3>
            <Badge>{CRM_TOTAL}</Badge>
            <div className="ms-auto flex items-center gap-sm">
              <Button variant="secondary" size="sm" tabIndex={-1}>
                <IconUpload size={16} aria-hidden="true" />
                {copy.actions.import}
              </Button>
              <Button variant="secondary" size="sm" tabIndex={-1}>
                <IconBuildingPlus size={16} aria-hidden="true" />
                {copy.actions.addCompany}
              </Button>
              <Button size="sm" tabIndex={-1}>
                <IconUserPlus size={16} aria-hidden="true" />
                {copy.actions.addPerson}
              </Button>
            </div>
          </div>
        </header>
        {children}
      </div>
    </div>
  )
}
