"use client"

import * as React from "react"
import {
  IconFileDescription,
  IconFileInvoice,
  IconFileText,
  IconMessage,
  IconPresentation,
  IconStarFilled,
  IconUser,
  IconUserQuestion,
  IconUsers,
} from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Badge, type BadgeProps } from "@/registry/werewolf/ui/badge"
import { DataTrend } from "@/registry/werewolf/ui/data-trend"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/werewolf/ui/table"
import type { HomeCopy } from "@/lib/docs/home"
import type { Lang } from "@/lib/i18n"
import {
  CRM_CONTACTS,
  CRM_FOLLOWUPS,
  CRM_OWNERS,
  CRM_PIPELINE,
  CRM_STATS,
  CRM_TOTAL,
  CRM_TYPES,
  formatNumber,
  type CrmStat,
  type DashboardBlockId,
  type FollowUpKind,
  type LeadStatus,
  type LeadType,
} from "./data"

type Copy = HomeCopy["dashboard"]
type BlockProps = { lang: Lang; copy: Copy }

const TYPE_VARIANT: Record<LeadType, BadgeProps["variant"]> = {
  customer: "green",
  investor: "purple",
  lead: "blue",
  analyst: "orange",
}

/** One chart color per type, for the share bar and its legend. */
const TYPE_CHART: Record<LeadType, string> = {
  customer: "bg-chart-1",
  investor: "bg-chart-2",
  lead: "bg-chart-3",
  analyst: "bg-chart-4",
}

const STATUS_VARIANT: Record<LeadStatus, BadgeProps["variant"]> = {
  lead: "default",
  contacted: "default",
  qualified: "info",
  proposal: "warning",
  demo: "success",
}

const STAT_ICONS: Record<CrmStat["id"], typeof IconUser> = {
  total: IconUsers,
  customers: IconUser,
  proposal: IconFileDescription,
  unassigned: IconUserQuestion,
}

const FOLLOWUP_ICONS: Record<FollowUpKind, typeof IconUser> = {
  quote: IconFileInvoice,
  demo: IconPresentation,
  proposal: IconFileText,
  checkin: IconMessage,
}

/**
 * One block of the CRM screen: a framed cell with a title. The content reflows to any size (the blocks change size
 * as they fly), so each block is a size container and drops detail when it is small.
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
        // A card on the page surface: a border and no shadow, padded one step less above and below (DESIGN.md 9.4,
        // rules 7 and 9).
        "@container flex size-full min-h-0 min-w-0 flex-col gap-md overflow-clip rounded-container border border-border bg-background-page px-lg py-md",
        className,
      )}
    >
      <div className="flex min-w-0 items-center justify-between gap-sm">
        {/* A picture of an app, not part of the page: its title is no heading, so the page outline stays the page's. */}
        <p className="truncate text-sm font-medium text-text-primary">{title}</p>
        {aside}
      </div>
      {children}
    </div>
  )
}

/** A count on the right of a row, in the same place in every list. */
const Count = ({ lang, value }: { lang: Lang; value: number }) => (
  <span className="shrink-0 text-sm text-text-secondary tabular-nums">{formatNumber(lang, value)}</span>
)

// The four counts share one bordered frame divided by borders, not four Cards: the metric strip of the Pro screens
// (DESIGN.md 9.4, rule 22). A smaller card keeps the first two, the smallest only the first.
function StatsBlock({ lang, copy }: BlockProps) {
  return (
    <div
      data-slot="dashboard-block"
      data-block="stats"
      className="@container size-full min-h-0 min-w-0 overflow-clip rounded-container border border-border bg-background-page"
    >
      <div className="grid h-full grid-cols-1 @min-[22rem]:grid-cols-2 @min-[40rem]:grid-cols-4">
        {CRM_STATS.map((stat, index) => {
          const Icon = STAT_ICONS[stat.id]
          return (
            <DataTrend
              key={stat.id}
              size="sm"
              label={copy.stats.labels[stat.id]}
              leadingIcon={<Icon size={16} />}
              value={formatNumber(lang, stat.value)}
              trend={stat.trend}
              change={formatNumber(lang, stat.change)}
              comparison={copy.stats.comparison}
              className={cn(
                "justify-center border-border px-xl py-lg",
                index > 0 && "border-s",
                index === 1 && "hidden @min-[22rem]:flex",
              index > 1 && "hidden @min-[40rem]:flex",
              )}
            />
          )
        })}
      </div>
    </div>
  )
}

function PipelineBlock({ lang, copy }: BlockProps) {
  const max = Math.max(...CRM_PIPELINE.map((step) => step.count))
  return (
    <Block id="pipeline" title={copy.pipeline.title}>
      <ul className="flex min-h-0 flex-1 flex-col justify-between gap-xs">
        {CRM_PIPELINE.map((step) => (
          <li key={step.status} className="flex min-w-0 items-center gap-sm text-sm">
            <span className="w-24 shrink-0 truncate text-text-secondary">{copy.pipeline.statuses[step.status]}</span>
            <span className="h-2 min-w-0 flex-1 overflow-clip rounded-full bg-background-sunken">
              <span
                className="block h-full rounded-full bg-chart-1"
                style={{ width: `${(step.count / max) * 100}%` }}
              />
            </span>
            <Count lang={lang} value={step.count} />
          </li>
        ))}
      </ul>
    </Block>
  )
}

function TypesBlock({ lang, copy }: BlockProps) {
  return (
    <Block id="types" title={copy.types.title}>
      <div className="flex min-h-0 flex-1 flex-col gap-md">
        {/* The share of each type as one bar, cut in the legend's colors. */}
        <span
          data-pin-target="after-1"
          data-pin-at="end"
          className="flex h-2 shrink-0 gap-2xs overflow-clip rounded-full"
        >
          {CRM_TYPES.map((item) => (
            <span key={item.type} className={TYPE_CHART[item.type]} style={{ flexGrow: item.count }} />
          ))}
        </span>
        <ul className="flex min-h-0 flex-1 flex-col justify-between gap-xs">
          {CRM_TYPES.map((item) => (
            <li key={item.type} className="flex min-w-0 items-center gap-sm text-sm">
              <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", TYPE_CHART[item.type])} />
              <span className="min-w-0 flex-1 truncate text-text-primary">{copy.types.items[item.type]}</span>
              <Count lang={lang} value={item.count} />
            </li>
          ))}
        </ul>
      </div>
    </Block>
  )
}

function Owner({ name, copy }: { name: string | null; copy: Copy }) {
  return name ? (
    <span className="flex min-w-0 items-center gap-sm">
      <Avatar size="sm" alt="" name={name} />
      <span className="truncate text-text-primary">{name}</span>
    </span>
  ) : (
    <span className="flex min-w-0 items-center gap-sm text-text-tertiary">
      <Avatar size="sm" alt="" color="gray">
        <IconUser size={12} />
      </Avatar>
      <span className="truncate">{copy.owners.unassigned}</span>
    </span>
  )
}

function OwnersBlock({ lang, copy }: BlockProps) {
  return (
    <Block id="owners" title={copy.owners.title}>
      <ul className="flex min-h-0 flex-1 flex-col justify-between gap-xs">
        {CRM_OWNERS.map((owner) => (
          <li key={owner.name ?? "unassigned"} className="flex min-w-0 items-center justify-between gap-sm text-sm">
            <Owner name={owner.name} copy={copy} />
            <Count lang={lang} value={owner.count} />
          </li>
        ))}
      </ul>
    </Block>
  )
}

function FollowupsBlock({ copy }: BlockProps) {
  return (
    <Block id="followups" title={copy.followups.title}>
      {/* The list wraps into a second column that is clipped away, so a follow-up that does not fit hides whole. */}
      <ul className="flex min-h-0 flex-1 flex-col flex-wrap content-start gap-sm overflow-hidden">
        {CRM_FOLLOWUPS.map((item) => {
          const Icon = FOLLOWUP_ICONS[item.kind]
          return (
            <li key={item.contact} className="flex w-full min-w-0 items-center gap-sm text-sm">
              <span className="hidden size-element-sm shrink-0 items-center justify-center rounded-element bg-background-sunken @min-[16rem]:flex">
                <Icon size={16} aria-hidden="true" className="text-icon-secondary" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-text-primary">{copy.followups.items[item.kind]}</span>
                <span className="truncate text-xs text-text-secondary">{item.contact}</span>
              </span>
              <Badge size="sm" variant={item.due === "today" ? "warning" : "default"}>
                {copy.followups.due[item.due]}
              </Badge>
            </li>
          )
        })}
      </ul>
    </Block>
  )
}

function ContactsBlock({ lang, copy }: BlockProps) {
  const showing = copy.contacts.showing
    .replace("{n}", formatNumber(lang, CRM_CONTACTS.length))
    .replace("{total}", formatNumber(lang, CRM_TOTAL))
  return (
    <Block
      id="contacts"
      title={copy.contacts.title}
      aside={<span className="shrink-0 text-xs text-text-tertiary tabular-nums">{showing}</span>}
    >
      <div className="min-h-0 flex-1">
        <Table className="text-sm">
          <TableHeader>
            <TableRow>
              <TableHead>{copy.contacts.columns.name}</TableHead>
              <TableHead className="hidden @min-[24rem]:table-cell">{copy.contacts.columns.type}</TableHead>
              <TableHead className="hidden @min-[34rem]:table-cell">{copy.contacts.columns.status}</TableHead>
              <TableHead className="hidden @min-[44rem]:table-cell">{copy.contacts.columns.owner}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {CRM_CONTACTS.map((contact, row) => (
              <TableRow key={contact.name}>
                <TableCell className="py-xs">
                  <span className="flex min-w-0 items-center gap-sm">
                    <Avatar alt="" name={contact.name} shape="square" size="md" />
                    <span className="flex min-w-0 flex-col">
                      <span className="flex items-center gap-xs font-medium">
                        <span className="truncate">{contact.name}</span>
                        {contact.important ? (
                          <IconStarFilled
                            size={12}
                            aria-hidden="true"
                            className="shrink-0 fill-warning stroke-warning"
                          />
                        ) : null}
                      </span>
                      <span className="truncate text-xs text-text-secondary">
                        {contact.domain ?? copy.contacts.noDomain}
                      </span>
                    </span>
                  </span>
                </TableCell>
                <TableCell className="hidden py-xs @min-[24rem]:table-cell">
                  <Badge
                    size="sm"
                    variant={TYPE_VARIANT[contact.type]}
                    data-pin-target={row === 1 ? "after-2" : undefined}
                  >
                    {copy.types.items[contact.type]}
                  </Badge>
                </TableCell>
                <TableCell className="hidden py-xs @min-[34rem]:table-cell">
                  <Badge size="sm" variant={STATUS_VARIANT[contact.status]} dot>
                    {copy.pipeline.statuses[contact.status]}
                  </Badge>
                </TableCell>
                <TableCell className="hidden py-xs @min-[44rem]:table-cell">
                  <Owner name={contact.owner} copy={copy} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Block>
  )
}

const BLOCKS: Record<DashboardBlockId, (props: BlockProps) => React.ReactNode> = {
  stats: StatsBlock,
  pipeline: PipelineBlock,
  contacts: ContactsBlock,
  types: TypesBlock,
  owners: OwnersBlock,
  followups: FollowupsBlock,
}

export function DashboardBlock({ id, lang, copy }: { id: DashboardBlockId } & BlockProps) {
  const Component = BLOCKS[id]
  return <Component lang={lang} copy={copy} />
}
