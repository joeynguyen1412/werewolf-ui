"use client"

import { IconLink } from "@tabler/icons-react"

import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import { Input } from "@/registry/werewolf/ui/input"
import { Progress } from "@/registry/werewolf/ui/progress"
import { Switch } from "@/registry/werewolf/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import type { HomeCopy } from "@/lib/docs/home"

/**
 * The screen the seed section changes. It is built from the registry's own components and token classes and carries
 * no theme of its own, so it follows the page's real theme: whatever the controls set is what this draws.
 */
export function SeedDemo({ copy }: { copy: HomeCopy["seed"]["demo"]; dashboard?: HomeCopy["dashboard"] }) {
  return (
    <div
      data-slot="seed-demo"
      className="flex min-w-0 flex-col gap-lg rounded-shell bg-background-page p-lg ring-1 ring-border shadow-high sm:p-xl"
    >
      <div className="flex items-center justify-between gap-md">
        <div className="flex min-w-0 items-center gap-sm">
          <p className="truncate text-heading-2">{copy.title}</p>
          <Badge size="sm" variant="success" dot className="shrink-0">
            {copy.status}
          </Badge>
        </div>
        <Button variant="solid" size="md" className="shrink-0">
          {copy.publish}
        </Button>
      </div>

      <div className="grid gap-md sm:grid-cols-2">
        <div className="flex min-w-0 flex-col justify-between gap-md rounded-container surface-panel p-lg">
          <div className="flex items-start justify-between gap-sm">
            <div className="flex flex-col gap-2xs">
              <span className="text-sm text-text-secondary">{copy.requests}</span>
              <span className="text-heading-1 tabular-nums">84,200</span>
            </div>
            <Badge size="sm" variant="success">
              +12%
            </Badge>
          </div>
          <Progress label={copy.quota} value={68} />
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-md rounded-container surface-panel p-lg">
          <Tabs defaultValue="production">
            <TabsList variant="segmented" size="md" fullWidth aria-label={copy.title}>
              <TabsTrigger value="preview" aria-controls={undefined}>
                {copy.preview}
              </TabsTrigger>
              <TabsTrigger value="production" aria-controls={undefined}>
                {copy.production}
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex flex-col gap-sm">
            <Switch size="md" label={copy.autoDeploy} defaultChecked />
            <Switch size="md" label={copy.strictChecks} defaultChecked />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-md rounded-container surface-panel p-lg">
        <div className="flex flex-col gap-xs">
          <label htmlFor="seed-demo-webhook" className="text-sm font-medium text-text-primary">
            {copy.webhookLabel}
          </label>
          <Input
            id="seed-demo-webhook"
            size="md"
            type="url"
            defaultValue="https://api.kestrel.dev/hooks/deploy"
            leadingIcon={<IconLink size={16} />}
          />
        </div>
        <Checkbox label={copy.notifyFailure} defaultChecked />
        <div className="flex items-center justify-end gap-sm pt-2xs">
          <Button variant="secondary" size="md">
            {copy.reset}
          </Button>
          <Button variant="glossy" size="md">
            {copy.save}
          </Button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-sm rounded-container surface-panel p-lg">
        <span className="text-sm font-medium text-text-primary">{copy.checksTitle}</span>
        <ul className="flex flex-col divide-y divide-border">
          {copy.checks.map((item) => (
            <li key={item.name} className="flex min-w-0 items-center justify-between gap-md py-sm text-sm first:pt-xs last:pb-0">
              <span className="flex min-w-0 flex-col gap-2xs">
                <span className="truncate font-medium text-text-primary">{item.name}</span>
                <span className="truncate font-mono text-xs text-text-secondary">{item.meta}</span>
              </span>
              <Badge size="sm" variant={item.variant} className="shrink-0">
                {item.status}
              </Badge>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
