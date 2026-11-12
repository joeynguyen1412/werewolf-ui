"use client"

import { IconSearch } from "@tabler/icons-react"

import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import { Input } from "@/registry/werewolf/ui/input"
import { Progress } from "@/registry/werewolf/ui/progress"
import { Switch } from "@/registry/werewolf/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/werewolf/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import type { HomeCopy } from "@/lib/docs/home"
import { CRM_CONTACTS, CRM_FOLLOWUPS, CRM_STATS, CRM_TOTAL, type LeadType } from "./dashboard/data"

const TYPE_VARIANT: Record<LeadType, "success" | "purple" | "info" | "warning"> = {
  customer: "success",
  investor: "purple",
  lead: "info",
  analyst: "warning",
}

/**
 * The screen the seed section changes. It is built from the registry's own components and token classes and carries
 * no theme of its own, so it follows the page's real theme: whatever the controls set is what this draws.
 */
export function SeedDemo({ copy, dashboard }: { copy: HomeCopy["seed"]["demo"]; dashboard: HomeCopy["dashboard"] }) {
  const stats = CRM_STATS.filter((stat) => stat.id === "total" || stat.id === "customers")
  const done = 12
  return (
    <div
      data-slot="seed-demo"
      className="flex min-w-0 flex-col gap-lg rounded-page border border-border bg-background-page p-xl shadow-high"
    >
      <div className="flex flex-wrap items-center justify-between gap-md">
        <p className="text-heading-2">{dashboard.contacts.title}</p>
        <div className="flex flex-wrap items-center gap-sm">
          <Tabs defaultValue="people">
            <TabsList variant="segmented" size="sm" aria-label={dashboard.contacts.title}>
              <TabsTrigger value="people" aria-controls={undefined}>
                {dashboard.lists.items.people}
              </TabsTrigger>
              <TabsTrigger value="companies" aria-controls={undefined}>
                {dashboard.lists.items.companies}
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <Button variant="secondary" size="md">
            {dashboard.actions.import}
          </Button>
          <Button variant="solid" size="md">
            {dashboard.actions.addPerson}
          </Button>
        </div>
      </div>

      <div className="grid gap-md sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.id} className="flex flex-col gap-xs rounded-container border border-border bg-background-surface p-lg">
            <span className="text-sm text-text-secondary">{dashboard.stats.labels[stat.id]}</span>
            <span className="text-heading-1 tabular-nums">{stat.value}</span>
          </div>
        ))}
        <div className="flex flex-col justify-center gap-sm rounded-container border border-border bg-background-surface p-lg">
          <Progress
            label={copy.importing.replace("{done}", String(done)).replace("{total}", String(CRM_TOTAL))}
            value={(done / CRM_TOTAL) * 100}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-xl gap-y-md">
        <Input
          size="md"
          type="search"
          aria-label={dashboard.search}
          placeholder={dashboard.search}
          leadingIcon={<IconSearch size={16} />}
          className="min-w-48 flex-1"
        />
        <Switch size="md" label={copy.notifications} defaultChecked />
        <Checkbox label={copy.mine} defaultChecked />
      </div>

      <div className="overflow-clip rounded-container border border-border bg-background-surface">
        <Table aria-label={dashboard.contacts.title}>
          <TableHeader>
            <TableRow>
              <TableHead>{dashboard.contacts.columns.name}</TableHead>
              <TableHead>{dashboard.contacts.columns.type}</TableHead>
              <TableHead>{dashboard.contacts.columns.owner}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {CRM_CONTACTS.slice(0, 4).map((contact) => (
              <TableRow key={contact.name}>
                <TableCell className="font-medium">{contact.name}</TableCell>
                <TableCell>
                  <Badge size="sm" variant={TYPE_VARIANT[contact.type]}>
                    {dashboard.types.items[contact.type]}
                  </Badge>
                </TableCell>
                <TableCell className="text-text-secondary">{contact.owner ?? dashboard.owners.unassigned}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col gap-md rounded-container border border-border bg-background-surface p-lg">
        <span className="font-medium">{dashboard.followups.title}</span>
        <ul className="flex flex-col gap-sm">
          {CRM_FOLLOWUPS.slice(0, 2).map((item) => (
            <li key={item.contact} className="flex min-w-0 items-center justify-between gap-md text-sm">
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-text-primary">{dashboard.followups.items[item.kind]}</span>
                <span className="truncate text-xs text-text-secondary">{item.contact}</span>
              </span>
              <Badge size="sm" variant={item.due === "today" ? "warning" : "default"}>
                {dashboard.followups.due[item.due]}
              </Badge>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-md rounded-container border border-border bg-background-surface p-lg">
        <div className="flex flex-col gap-2xs">
          <span className="font-medium">{copy.storageTitle}</span>
          <span className="text-sm text-text-secondary">{copy.storageText}</span>
        </div>
        <Button variant="secondary" size="md">
          {copy.manage}
        </Button>
      </div>
    </div>
  )
}
