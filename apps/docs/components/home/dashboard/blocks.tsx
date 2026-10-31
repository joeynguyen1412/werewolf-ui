"use client"

import * as React from "react"
import { vi as viLocale } from "date-fns/locale"
import { IconPalette, IconPhone, IconPresentation, IconRocket } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Calendar } from "@/registry/werewolf/ui/calendar"
import { DataTrend } from "@/registry/werewolf/ui/data-trend"
import { Progress } from "@/registry/werewolf/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/werewolf/ui/table"
import type { HomeCopy } from "@/lib/docs/home"
import type { Lang } from "@/lib/i18n"
import {
  DASHBOARD_ACTIVITY,
  DASHBOARD_EVENTS,
  DASHBOARD_GOAL,
  DASHBOARD_MONTH,
  DASHBOARD_ORDERS,
  DASHBOARD_REVENUE,
  DASHBOARD_STATS,
  DASHBOARD_TODAY,
  formatMoney,
  formatNumber,
  formatPercent,
  type CalendarEventKind,
  type DashboardBlockId,
  type OrderStatus,
} from "./data"

type Copy = HomeCopy["dashboard"]
type BlockProps = { lang: Lang; copy: Copy }

const STATUS_VARIANT: Record<OrderStatus, "success" | "warning" | "default"> = {
  paid: "success",
  due: "warning",
  refunded: "default",
}

/**
 * One dashboard block: a framed cell with a title. The content reflows to any size (the blocks change size as they
 * fly), so each block is a size container and drops detail when it is small.
 */
function Block({
  id,
  title,
  aside,
  className,
  children,
}: {
  id: DashboardBlockId
  title: string
  aside?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      data-slot="dashboard-block"
      data-block={id}
      className={cn(
        "@container flex size-full min-h-0 min-w-0 flex-col gap-md overflow-clip rounded-container border border-border bg-background-surface p-lg",
        className,
      )}
    >
      <div className="flex min-w-0 items-center justify-between gap-sm">
        <h3 className="truncate text-sm font-medium text-text-primary">{title}</h3>
        {aside}
      </div>
      {children}
    </div>
  )
}

function StatsBlock({ lang, copy }: BlockProps) {
  return (
    <Block id="stats" title={copy.stats.title}>
      <div className="grid min-h-0 flex-1 grid-cols-1 content-center gap-lg @min-[30rem]:grid-cols-3">
        {DASHBOARD_STATS.map((stat, index) => (
          <DataTrend
            key={stat.id}
            size="sm"
            label={copy.stats.labels[stat.id]}
            value={stat.currency ? formatMoney(lang, stat.value) : formatNumber(lang, stat.value)}
            trend={stat.trend}
            change={formatPercent(lang, stat.change)}
            comparison={copy.stats.comparison}
            className={cn(index > 0 && "hidden @min-[30rem]:flex")}
          />
        ))}
      </div>
    </Block>
  )
}

/** The area under the revenue line, drawn on a 300 by 100 box that stretches to the block. */
function revenuePaths() {
  const max = Math.max(...DASHBOARD_REVENUE) * 1.08
  const min = Math.min(...DASHBOARD_REVENUE) * 0.85
  const step = 300 / (DASHBOARD_REVENUE.length - 1)
  const points = DASHBOARD_REVENUE.map((value, index) => [index * step, 100 - ((value - min) / (max - min)) * 100])
  const line = points.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ")
  return { line, area: `${line} L300 100 L0 100 Z` }
}

const REVENUE = revenuePaths()

function RevenueBlock({ copy }: BlockProps) {
  const ranges = (
    <div className="hidden shrink-0 items-center gap-2xs rounded-element bg-background-sunken p-2xs @min-[18rem]:flex">
      {copy.revenue.ranges.map((range, index) => (
        <span
          key={range}
          className={cn(
            "rounded-inner px-sm py-2xs text-xs",
            index === 1 ? "bg-background-raised text-text-primary shadow-low" : "text-text-secondary",
          )}
        >
          {range}
        </span>
      ))}
    </div>
  )
  return (
    <Block id="revenue" title={copy.revenue.title} aside={ranges}>
      <div className="relative min-h-0 flex-1">
        <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full">
          {[25, 50, 75].map((y) => (
            <line
              key={y}
              x1="0"
              x2="300"
              y1={y}
              y2={y}
              stroke="var(--color-border)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <path d={REVENUE.area} fill="var(--color-background-chart-1)" />
          <path
            d={REVENUE.line}
            fill="none"
            stroke="var(--color-chart-1)"
            strokeWidth="2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    </Block>
  )
}

function OrdersBlock({ lang, copy }: BlockProps) {
  return (
    <Block id="orders" title={copy.orders.title}>
      <div className="min-h-0 flex-1">
        <Table className="text-sm">
          <TableHeader>
            <TableRow>
              <TableHead>{copy.orders.customer}</TableHead>
              <TableHead className="hidden @min-[22rem]:table-cell">{copy.orders.status}</TableHead>
              <TableHead numeric>{copy.orders.amount}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {DASHBOARD_ORDERS.map((order) => (
              <TableRow key={order.name}>
                <TableCell>
                  <span className="flex min-w-0 items-center gap-sm">
                    <Avatar size="sm" alt="" name={order.name} />
                    <span className="truncate">{order.name}</span>
                  </span>
                </TableCell>
                <TableCell className="hidden @min-[22rem]:table-cell">
                  <Badge size="sm" variant={STATUS_VARIANT[order.status]} dot>
                    {copy.orders.statuses[order.status]}
                  </Badge>
                </TableCell>
                <TableCell numeric>{formatMoney(lang, order.amount)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Block>
  )
}

function GoalBlock({ copy }: BlockProps) {
  return (
    <Block id="goal" title={copy.goal.title}>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-sm">
        <Progress variant="circle" value={DASHBOARD_GOAL} showValue aria-label={copy.goal.label} />
        <p className="hidden text-center text-sm text-text-secondary @min-[12rem]:block">{copy.goal.caption}</p>
      </div>
    </Block>
  )
}

function ActivityBlock({ copy }: BlockProps) {
  const time = (minutes: number) =>
    minutes < 60
      ? copy.activity.minutes.replace("{n}", String(minutes))
      : copy.activity.hours.replace("{n}", String(Math.round(minutes / 60)))
  return (
    <Block id="activity" title={copy.activity.title}>
      <ul className="flex min-h-0 flex-col gap-md">
        {DASHBOARD_ACTIVITY.map((item) => (
          <li key={item.name} className="flex min-w-0 items-center gap-sm text-sm">
            <Avatar size="sm" alt="" name={item.name} />
            <span className="min-w-0 flex-1 truncate text-text-primary">
              {copy.activity.items[item.kind].replace("{name}", item.name.split(" ")[0])}
            </span>
            <span className="shrink-0 text-xs text-text-tertiary tabular-nums">{time(item.minutes)}</span>
          </li>
        ))}
      </ul>
    </Block>
  )
}

const captionText = (lang: Lang, date: Date) =>
  lang === "vi"
    ? `Tháng ${date.getMonth() + 1}, ${date.getFullYear()}`
    : date.toLocaleDateString("en-US", { month: "long", year: "numeric" })

const EVENT_ICONS: Record<CalendarEventKind, typeof IconPhone> = {
  review: IconPresentation,
  call: IconPhone,
  design: IconPalette,
  release: IconRocket,
}

function CalendarBlock({ lang, copy }: BlockProps) {
  return (
    <Block id="calendar" title={copy.calendar.title}>
      <div className="flex min-h-0 flex-1 flex-col items-center gap-md">
        <Calendar
          defaultMonth={DASHBOARD_MONTH}
          defaultValue={DASHBOARD_TODAY}
          weekStartsOn={1}
          locale={lang === "vi" ? viLocale : undefined}
          // A picture of a calendar: the month as a short line of text, so a long Vietnamese month name and the
          // selects never wrap under the arrows in a small card (Joey, 2026-10-31).
          captionLayout="label"
          formatters={{ formatCaption: (date) => captionText(lang, date) }}
          // The arrows are placed for the calendar's own padding; without it they follow the caption row to the edge.
          className="p-0 [&_nav]:inset-x-0 [&_nav]:top-0"
        />
        {/* The day's events fill the rest of the column. The list wraps into a second column that is clipped away,
            so an event that does not fit hides whole instead of being cut in half. */}
        <div className="hidden min-h-0 w-full flex-1 flex-col gap-sm @min-[14rem]:flex">
          <p className="text-xs text-text-secondary">{copy.calendar.next}</p>
          <ul className="flex min-h-0 flex-1 flex-col flex-wrap content-start gap-sm overflow-hidden">
            {DASHBOARD_EVENTS.map((event) => {
              const Icon = EVENT_ICONS[event.kind]
              return (
                <li key={event.kind} className="flex w-full min-w-0 items-center gap-sm text-sm">
                  <span className="flex size-element-sm shrink-0 items-center justify-center rounded-element bg-background-sunken">
                    <Icon size={16} aria-hidden="true" className="text-icon-secondary" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-text-primary">{copy.calendar.events[event.kind]}</span>
                  <span className="shrink-0 text-xs text-text-tertiary tabular-nums">{event.time}</span>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </Block>
  )
}

const BLOCKS: Record<DashboardBlockId, (props: BlockProps) => React.ReactNode> = {
  stats: StatsBlock,
  revenue: RevenueBlock,
  orders: OrdersBlock,
  goal: GoalBlock,
  activity: ActivityBlock,
  calendar: CalendarBlock,
}

export function DashboardBlock({ id, lang, copy }: { id: DashboardBlockId } & BlockProps) {
  const Component = BLOCKS[id]
  return <Component lang={lang} copy={copy} />
}
