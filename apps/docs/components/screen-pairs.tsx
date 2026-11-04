import * as React from "react"
import { IconChartLine, IconHome, IconSettings, IconUsers } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Card, CardContent } from "@/registry/werewolf/ui/card"
import { Input } from "@/registry/werewolf/ui/input"

/** The screen patterns that the docs page shows as a rendered pair: the right way, then the one to avoid. */
export type ScreenPairId =
  | "screen-shell"
  | "screen-topbar"
  | "screen-dialog"
  | "screen-table-phone"
  | "screen-metrics-phone"
  | "screen-overlay-phone"
  | "screen-permissions"
  | "screen-text"

// Titles inside the pictures are paragraphs, not headings: they are pictures of a screen, not part of the page outline.
const title = "text-sm font-medium text-text-primary"
const description = "text-sm text-text-secondary"
const small = "text-xs text-text-secondary"
const figure = "font-mono text-sm tabular-nums text-text-primary"

// A well inside a dialog: 4px in from the dialog edge, so its radius is the dialog radius minus 4px (rule 27).
const well = "rounded-[max(calc(var(--radius-page)-var(--spacing-xs)),0px)] border border-border bg-background-sunken"

// A phone-sized frame for the small screen pictures.
const phone = "mx-auto flex h-72 w-full max-w-60 flex-col overflow-hidden rounded-page border border-border-strong bg-background-page"

const METRICS = [
  ["Revenue", "$48k"],
  ["Orders", "1,204"],
  ["Refunds", "12"],
  ["Churn", "1.8%"],
] as const

const CUSTOMERS = [
  ["Northwind", "$2,400", "Active"],
  ["Acme Studio", "$980", "Active"],
  ["Lumen Labs", "$1,150", "Past due"],
] as const

function Rail({ edge }: { edge?: boolean }) {
  return (
    <div className={cn("flex w-10 shrink-0 flex-col items-center gap-md py-md", edge && "border-e border-border")}>
      <IconHome size={16} className="text-icon-primary" />
      <IconUsers size={16} className="text-icon-secondary" />
      <IconChartLine size={16} className="text-icon-secondary" />
      <IconSettings size={16} className="text-icon-secondary" />
    </div>
  )
}

function MetricFrame({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-3 rounded-container border border-border">
      {METRICS.slice(0, count).map(([label, value], i) => (
        <div key={label} className={cn("flex flex-col gap-2xs px-md py-sm", i > 0 && "border-s border-border")}>
          <p className="text-xs text-text-secondary">{label}</p>
          <p className={figure}>{value}</p>
        </div>
      ))}
    </div>
  )
}

function Shell({ good }: { good: boolean }) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-sm">
        <p className={title}>Customers</p>
        <Button size="sm">Add customer</Button>
      </div>
      <MetricFrame />
      <Card size="sm">
        <CardContent>
          <p className={description}>Recent activity</p>
        </CardContent>
      </Card>
    </>
  )
  if (good)
    return (
      <div className="flex overflow-hidden rounded-page border border-border bg-background-sunken">
        <Rail />
        <div className="m-xs ms-0 flex flex-1 flex-col gap-md rounded-container border border-border bg-background-page p-md">
          {content}
        </div>
      </div>
    )
  return (
    <div className="flex overflow-hidden rounded-page border border-border bg-background-page">
      <Rail edge />
      <div className="flex-1 p-md">
        <div className="flex flex-col gap-md rounded-container bg-background-raised p-md shadow-med ring-1 ring-border">{content}</div>
      </div>
    </div>
  )
}

function Topbar({ good }: { good: boolean }) {
  const links = ["Overview", "Customers", "Reports"]
  return (
    <div className="flex flex-col overflow-hidden rounded-page border border-border bg-background-page">
      <div
        className={cn(
          "flex h-10 items-center gap-md bg-background-page px-md",
          good ? "border-b border-border" : "shadow-med",
        )}
      >
        <p className={title}>Northwind</p>
        {links.map((link, i) => (
          // The current link carries the same 2px accent line as the underline Tabs.
          <div key={link} className="flex h-full flex-col justify-center">
            <p className={cn("text-xs", i === 0 ? "text-text-primary" : "text-text-secondary")}>{link}</p>
            {i === 0 && <span className="mt-xs h-0.5 rounded-full bg-accent" />}
          </div>
        ))}
      </div>
      <div className={cn("flex flex-col gap-md p-md", !good && "m-sm rounded-container border border-border bg-background-surface")}>
        <p className={title}>Overview</p>
        <MetricFrame />
      </div>
    </div>
  )
}

function DialogPicture({ good }: { good: boolean }) {
  const usage = (
    <div className="flex flex-col gap-xs">
      <p className="text-xs text-text-secondary">Used</p>
      <p className={figure}>186 GB of 500 GB</p>
    </div>
  )
  const rows = (
    <div className="flex flex-col">
      {["Uploads", "Backups", "Logs"].map((name, i) => (
        <div key={name} className={cn("flex items-center justify-between gap-sm rounded-item px-md py-xs", i === 1 && "bg-background-raised")}>
          <p className="text-sm text-text-primary">{name}</p>
          <Badge size="sm" variant={i === 2 ? "warning" : "success"}>
            {i === 2 ? "Almost full" : "Healthy"}
          </Badge>
        </div>
      ))}
    </div>
  )
  const header = (
    <div className="flex flex-col gap-2xs">
      <p className={title}>Project storage</p>
      <p className={small}>Space used by each region</p>
    </div>
  )
  const footer = (
    <div className="flex justify-end gap-sm">
      <Button size="sm" variant="secondary">
        Close
      </Button>
      <Button size="sm">Add region</Button>
    </div>
  )
  if (good)
    return (
      <div className="flex flex-col gap-xs rounded-page bg-background-raised p-xs shadow-med ring-1 ring-border">
        <div className="px-md pt-md">{header}</div>
        <div className={cn(well, "p-md")}>{usage}</div>
        <div className={cn(well, "p-xs")}>{rows}</div>
        <div className="px-md pb-md">{footer}</div>
      </div>
    )
  return (
    <div className="flex flex-col gap-sm rounded-page bg-background-sunken p-sm shadow-med ring-1 ring-border">
      <div className="px-sm pt-sm">{header}</div>
      <Card size="sm" className="shadow-low">
        <CardContent>{usage}</CardContent>
      </Card>
      <Card size="sm" className="shadow-low">
        <CardContent className="p-xs">{rows}</CardContent>
      </Card>
      <div className="px-sm pb-sm">{footer}</div>
    </div>
  )
}

function PhoneHeader({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border px-md py-sm">
      <p className={title}>{label}</p>
      <IconSettings size={16} className="text-icon-secondary" />
    </div>
  )
}

function TablePhone({ good }: { good: boolean }) {
  if (good)
    return (
      <div className={phone}>
        <PhoneHeader label="Customers" />
        <ul className="flex flex-col px-md">
          {CUSTOMERS.map(([name, mrr, status]) => (
            <li key={name} className="flex min-h-11 flex-col justify-center gap-2xs border-b border-border py-sm">
              <div className="flex items-center justify-between gap-sm">
                <p className="text-sm text-text-primary">{name}</p>
                <p className={figure}>{mrr}</p>
              </div>
              <div className="flex items-center justify-between gap-sm">
                <p className={small}>Team plan</p>
                <Badge size="sm" variant={status === "Active" ? "success" : "warning"}>
                  {status}
                </Badge>
              </div>
            </li>
          ))}
        </ul>
      </div>
    )
  return (
    <div className={phone}>
      <PhoneHeader label="Customers" />
      <div className="flex flex-col px-xs">
        <div className="grid grid-cols-5 gap-2xs border-b border-border py-xs text-xs text-text-tertiary">
          <p>Name</p>
          <p>Plan</p>
          <p>MRR</p>
          <p>Seats</p>
          <p>Status</p>
        </div>
        {CUSTOMERS.map(([name, mrr, status]) => (
          <div key={name} className="grid grid-cols-5 gap-2xs border-b border-border py-xs text-xs text-text-primary">
            <p className="truncate">{name}</p>
            <p className="truncate">Team</p>
            <p className="truncate">{mrr}</p>
            <p>12</p>
            <p className="truncate">{status}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function MetricsPhone({ good }: { good: boolean }) {
  if (good)
    return (
      <div className={phone}>
        <PhoneHeader label="Overview" />
        <div className="p-md">
          <div className="grid grid-cols-2 rounded-container border border-border">
            {METRICS.map(([label, value], i) => (
              <div
                key={label}
                className={cn("flex flex-col gap-2xs px-md py-sm", i % 2 === 1 && "border-s border-border", i > 1 && "border-t border-border")}
              >
                <p className="text-xs text-text-secondary">{label}</p>
                <p className={figure}>{value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  return (
    <div className={phone}>
      <PhoneHeader label="Overview" />
      <div className="flex flex-col gap-sm p-md">
        {METRICS.map(([label, value]) => (
          <Card key={label} size="sm">
            <CardContent className="flex items-center justify-between gap-sm">
              <p className="text-xs text-text-secondary">{label}</p>
              <p className={figure}>{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

function OverlayPhone({ good }: { good: boolean }) {
  return (
    <div className={cn(phone, "relative")}>
      <PhoneHeader label="Storage" />
      <div className="absolute inset-0 bg-overlay-scrim" />
      {good ? (
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-md rounded-t-page border-t border-border bg-background-raised p-md">
          <p className={title}>Project storage</p>
          <div className={cn(well, "p-md")}>
            <p className={figure}>186 GB of 500 GB</p>
          </div>
          <Button size="sm" className="w-full">
            Add region
          </Button>
        </div>
      ) : (
        <div className="absolute inset-x-md top-1/4 flex flex-col gap-sm overflow-hidden rounded-page bg-background-raised p-md shadow-high ring-1 ring-border">
          <p className={title}>Project storage</p>
          <div className="grid grid-cols-4 gap-2xs text-xs text-text-primary">
            <p className="truncate">Region</p>
            <p className="truncate">Used</p>
            <p className="truncate">Copies</p>
            <p className="truncate">Status</p>
          </div>
          <p className="truncate text-xs text-text-secondary">Uploads, Backups, Logs, Cache, Archive</p>
        </div>
      )}
    </div>
  )
}

function Permissions({ good }: { good: boolean }) {
  if (good)
    return (
      <div className="flex flex-col gap-lg">
        <div className="flex flex-col gap-2xs">
          <p className="text-xs text-text-secondary">Workspace</p>
          <p className="text-sm text-text-primary">Northwind</p>
        </div>
        <div className="flex flex-col items-start gap-xs">
          <Button size="sm" variant="secondary" disabled>
            Export
          </Button>
          <p className={small}>Only admins can export. Ask an admin for access.</p>
        </div>
      </div>
    )
  return (
    <div className="flex flex-col gap-lg">
      <Input size="sm" disabled defaultValue="Northwind" aria-label="Workspace" />
      <div className="flex flex-col items-start">
        <Button size="sm" variant="secondary" disabled>
          Export
        </Button>
      </div>
    </div>
  )
}

const LONG_TITLE = "Báo cáo doanh thu theo khu vực và kênh bán hàng"

function LongText({ good }: { good: boolean }) {
  return (
    <div className="flex w-full max-w-64 flex-col gap-md">
      <p className={cn("text-heading-3 text-text-primary", !good && "truncate")}>{LONG_TITLE}</p>
      <div className="flex items-center justify-between gap-sm border-b border-border py-xs">
        <p className={cn("text-sm text-text-primary", good ? "truncate" : "whitespace-normal")}>Công ty Cổ phần Thương mại Đông Nam</p>
        <p className={figure}>12.480</p>
      </div>
    </div>
  )
}

const PAIRS: Record<ScreenPairId, (props: { good: boolean }) => React.ReactNode> = {
  "screen-shell": Shell,
  "screen-topbar": Topbar,
  "screen-dialog": DialogPicture,
  "screen-table-phone": TablePhone,
  "screen-metrics-phone": MetricsPhone,
  "screen-overlay-phone": OverlayPhone,
  "screen-permissions": Permissions,
  "screen-text": LongText,
}

/**
 * Two small panels with real components: the first follows the pattern, the second breaks it. `text` holds one line
 * per panel ("Do: ..." then "Avoid: ..."); the Markdown version of the page prints those lines instead.
 */
export function ScreenPair({ id, text }: { id: ScreenPairId; text: string }) {
  const [good, bad] = text.split("\n")
  const Pair = PAIRS[id]
  return (
    <div data-slot="screen-pair" data-pair={id} className="grid gap-md md:grid-cols-2">
      {[
        [true, good],
        [false, bad],
      ].map(([isGood, caption]) => (
        <figure
          key={String(isGood)}
          data-good={isGood || undefined}
          className="flex flex-col gap-md rounded-container border border-border bg-background-page p-lg"
        >
          {/* A picture of a screen: hidden from screen readers and out of the tab order; the caption says it. */}
          <div inert aria-hidden="true" className="flex min-h-0 flex-1 flex-col justify-center">
            <Pair good={Boolean(isGood)} />
          </div>
          <figcaption className="text-xs text-text-secondary">{caption}</figcaption>
        </figure>
      ))}
    </div>
  )
}
