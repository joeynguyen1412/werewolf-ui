import * as React from "react"
import {
  IconCalendar,
  IconChartBar,
  IconLayoutDashboard,
  IconPlus,
  IconReceipt,
  IconSearch,
  IconSettings,
  IconUsers,
} from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Button } from "@/registry/werewolf/ui/button"
import type { HomeCopy } from "@/lib/docs/home"
import type { DashboardBlockId } from "./data"

const NAV_ICONS = [IconLayoutDashboard, IconReceipt, IconUsers, IconChartBar, IconCalendar, IconSettings]

/** Where each block sits on the whole dashboard: numbers on top, the chart under them, the calendar down the side. */
export const DASHBOARD_GRID: React.CSSProperties = {
  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  gridTemplateRows: "minmax(0, 0.95fr) minmax(0, 2fr) minmax(0, 1.75fr)",
  gridTemplateAreas: '"stats stats stats calendar" "revenue revenue revenue calendar" "orders orders goal activity"',
}

export const gridArea = (id: DashboardBlockId): React.CSSProperties => ({ gridArea: id })

/**
 * The app frame around the six blocks, in the site's own layout (Joey, 2026-10-30): the sidebar and the top bar sit
 * on the gray canvas, and the page content floats on it as one rounded panel, inset from the right and bottom edges.
 * Decorative: the homepage draws it as a picture of a screen.
 */
export function DashboardShell({
  copy,
  className,
  style,
  decorative,
  active = 0,
  title,
  children,
  ref,
}: {
  copy: HomeCopy["dashboard"]
  /** Which sidebar page is current, and the top bar title (the page's name by default). */
  active?: number
  title?: string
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
        "flex overflow-clip rounded-page border border-border bg-background-sunken text-text-primary",
        className,
      )}
    >
      <nav className="flex w-56 shrink-0 flex-col gap-2xs p-md">
        <div className="mb-md flex items-center gap-sm px-sm py-xs">
          <span className="flex size-6 items-center justify-center rounded-item bg-accent text-xs font-medium text-text-on-accent">
            {copy.workspace.charAt(0)}
          </span>
          <span className="truncate text-sm font-medium">{copy.workspace}</span>
        </div>
        {copy.nav.map((item, index) => {
          const Icon = NAV_ICONS[index] ?? IconLayoutDashboard
          return (
            <span
              key={item}
              className={cn(
                "flex h-element-md items-center gap-sm rounded-element px-sm text-sm",
                index === active ? "bg-background-raised text-text-primary shadow-low" : "text-text-secondary",
              )}
            >
              <Icon size={16} aria-hidden="true" className={index === active ? "text-icon-primary" : "text-icon-secondary"} />
              {item}
            </span>
          )
        })}
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-14 shrink-0 items-center gap-md ps-sm pe-xl">
          <span className="flex-1 truncate text-md font-medium">{title ?? copy.nav[active]}</span>
          <span className="flex h-element-sm w-56 items-center gap-sm rounded-element border border-border bg-background-surface px-sm text-sm text-text-tertiary">
            <IconSearch size={16} aria-hidden="true" className="text-icon-secondary" />
            {copy.search}
          </span>
          <Button size="sm" tabIndex={-1}>
            <IconPlus size={16} aria-hidden="true" />
            {copy.action}
          </Button>
          <Avatar size="sm" alt="" name="Sam Rivera" />
        </div>
        <div
          data-slot="dashboard-panel"
          className="me-sm mb-sm flex min-h-0 flex-1 flex-col rounded-page border border-border bg-background-page shadow-low [--ring-offset-color:var(--color-background-page)]"
        >
          {children}
        </div>
      </div>
    </div>
  )
}
