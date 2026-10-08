"use client"

import * as React from "react"
import { CheckCircleIcon, CheckIcon, CopyIcon, XCircleIcon } from "@phosphor-icons/react"

import { Button } from "@/registry/werewolf/ui/button"
import { Input } from "@/registry/werewolf/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/werewolf/ui/select"
import { Switch } from "@/registry/werewolf/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import { cn } from "@/registry/werewolf/lib/utils"
import type { ComponentSpec } from "@/lib/spec"
import { exampleId, SECTION_TITLES, sectionsFor, variantId, type SectionId } from "@/lib/doc-sections"
import { usage } from "@/lib/usage"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import {
  controlsFor,
  defaultValues,
  inactiveControls,
  optionLabel,
  previewCode,
  previewTree,
  variantTrees,
  visualEnums,
  type Control,
  type Values,
} from "@/lib/previews"
import { registryItemUrl } from "@/lib/site-url.mjs"
import { OnThisPage } from "./on-this-page"

// Headings clear the sticky bar (settings from md, the menu bar below md) when reached through an anchor link.
const anchorClassName = "scroll-mt-(--spacing-4xl)"

export function ComponentDoc({ spec }: { spec: ComponentSpec }) {
  const sections = sectionsFor(spec)
  const shown = new Set(sections.map((s) => s.id))
  return (
    <div className="mx-auto flex max-w-6xl gap-2xl px-xl py-2xl">
      <main className="flex min-w-0 flex-1 flex-col gap-3xl">
        <header className="flex flex-col gap-md">
          <h1 className="text-heading-1">{spec.title}</h1>
          <p className="max-w-prose text-body text-text-secondary">{spec.description}</p>
        </header>

        {shown.has("preview") && <PreviewSection spec={spec} />}
        {shown.has("usage") && <UsageSection name={spec.name} />}
        {shown.has("variants") && <VariantsSection spec={spec} />}
        {shown.has("examples") && <ExamplesSection spec={spec} />}
        {shown.has("guidelines") && <GuidelinesSection spec={spec} />}
        {shown.has("props") && <PropsSection spec={spec} />}
        {shown.has("anatomy") && <AnatomySection spec={spec} />}
        {shown.has("a11y") && <A11ySection spec={spec} />}
        {shown.has("install") && <InstallSection name={spec.name} />}
      </main>
      <OnThisPage sections={sections} />
    </div>
  )
}

function Section({ id, className, children }: { id: SectionId; className?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-lg", className)}>
      <h2 id={id} className={cn(anchorClassName, "text-heading-3")}>
        {SECTION_TITLES[id]}
      </h2>
      {children}
    </section>
  )
}

function ListBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="flex flex-col gap-sm">
      <h3 className="text-md font-medium text-text-primary">{title}</h3>
      <ul className="flex list-disc flex-col gap-sm pl-lg text-sm text-text-secondary">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

function UsageSection({ name }: { name: string }) {
  const { when, whenNot } = usage[name] ?? { when: [], whenNot: [] }
  return (
    <Section id="usage">
      <div className="grid gap-xl md:grid-cols-2">
        <ListBlock title="When to use" items={when} />
        <ListBlock title="When not to use" items={whenNot} />
      </div>
    </Section>
  )
}

function VariantsSection({ spec }: { spec: ComponentSpec }) {
  return (
    <Section id="variants" className="gap-2xl">
      {visualEnums(spec).map(([prop, p]) => (
        <VariantGroup key={prop} spec={spec} prop={prop} description={p.description} defaultValue={String(p.default ?? "")} />
      ))}
    </Section>
  )
}

function VariantGroup({ spec, prop, description, defaultValue }: { spec: ComponentSpec; prop: string; description: string; defaultValue: string }) {
  const variants = React.useMemo(() => variantTrees(spec, prop), [spec, prop])
  const all = variants.flatMap((v) => v.tree)
  const code = previewCode(all)
  const id = variantId(prop)
  return (
    <section aria-labelledby={id} className="flex flex-col gap-md">
      <div className="flex flex-col gap-xs">
        <h3 id={id} className={cn(anchorClassName, "font-mono text-md font-medium text-text-primary")}>
          {prop}
        </h3>
        <p className="max-w-prose text-sm text-text-secondary">{description}</p>
      </div>
      {/* All values of the prop in one cell, so they compare side by side. */}
      <DemoCell code={code} labelledBy={id}>
        {/* Each value takes its own width (at least 7rem, so short ones line up in columns) and the row wraps only
            when the next one does not fit: a size set stays on one row, a wide preview moves down whole instead
            of being cut. Items in a row stretch to the tallest, so previews center on one line and labels share
            the line below them. gap-x-2xl keeps two wide previews (two lists, two fields) from reading as one. */}
        <ul className="flex flex-wrap justify-center gap-x-2xl gap-y-xl p-xl">
          {variants.map(({ value, tree }) => (
            <li key={value} className="flex max-w-full min-w-28 flex-col items-center gap-md">
              {/* A preview wider than the cell (lg tabs on a phone) scrolls; safe centering keeps its start reachable. */}
              <div className="flex max-w-full flex-1 items-center justify-center-safe overflow-x-auto">
                {/* open is true, so something shown by state (a toast) shows in every cell; dialogs open only on a control. */}
                {renderJsx(tree, { components: scopeComponents, values: { ...exampleHandlers, open: true, setOpen: () => {} } })}
              </div>
              <p className="flex items-center gap-sm text-sm">
                <span className="font-mono text-text-primary">{value}</span>
                {optionLabel(spec.name, prop, value) && <span className="text-text-secondary">{optionLabel(spec.name, prop, value)}</span>}
                {value === defaultValue && <span className="text-text-tertiary">default</span>}
              </p>
            </li>
          ))}
        </ul>
      </DemoCell>
    </section>
  )
}

/**
 * A demo and its code as the two tabs of one cell. Copy sits on the tab row, outside the panels, so it shows on both
 * tabs. The tab list is named by the heading above the cell.
 */
function DemoCell({ code, labelledBy, children }: { code: string; labelledBy: string; children: React.ReactNode }) {
  return (
    <Tabs defaultValue="preview" className="gap-0 rounded-container border border-border bg-background-page">
      <div className="flex items-center justify-between gap-md border-b border-border px-md py-sm">
        <TabsList variant="segmented" size="sm" aria-labelledby={labelledBy}>
          <TabsTrigger value="preview">Preview</TabsTrigger>
          <TabsTrigger value="code">Code</TabsTrigger>
        </TabsList>
        <CopyButton code={code} />
      </div>
      {/* A toast stack is fixed to the corner of the screen; in a demo it stays in the cell, next to its code. */}
      <TabsContent
        value="preview"
        className="[&_[data-slot=toast-viewport]]:static [&_[data-slot=toast-viewport]]:w-96 [&_[data-slot=toast-viewport]]:max-w-full [&_[data-slot=toast-viewport]]:p-0"
      >
        {children}
      </TabsContent>
      <TabsContent value="code">
        <pre className="overflow-x-auto rounded-b-container bg-background-sunken p-lg font-mono text-sm text-text-primary">
          <code>{code}</code>
        </pre>
      </TabsContent>
    </Tabs>
  )
}

function PreviewSection({ spec }: { spec: ComponentSpec }) {
  const controls = React.useMemo(() => controlsFor(spec), [spec])
  const defaults = React.useMemo(() => defaultValues(controls), [controls])
  const [values, setValues] = React.useState<Values>(defaults)
  const inactive = inactiveControls(spec.name, values)
  const tree = previewTree(spec, values)
  const code = previewCode(tree)
  const [open, setOpen] = React.useState(true)
  // Something shown by state (a toast that closed on its own) shows again when a control changes.
  React.useEffect(() => setOpen(true), [values])

  const reset = () => setValues(defaults)

  // The props panel is part of the Preview tab, so the Code tab gets the full width of the cell. Values live here,
  // so they survive a switch to Code and back.
  return (
    <Section id="preview">
      <DemoCell code={code} labelledBy="preview">
        {/* A component with nothing to change in its preview (Breadcrumb) gets no panel, and the demo the full width. */}
        <div className={cn("grid", controls.length > 0 && "lg:grid-cols-[minmax(0,1fr)_280px]")}>
          <div className="flex min-h-[240px] items-center justify-center p-xl">
            {renderJsx(tree, { components: scopeComponents, values: { ...exampleHandlers, open, setOpen } })}
          </div>
          {controls.length > 0 && (
            <ControlsPanel
              controls={controls}
              values={values}
              inactive={inactive}
              onChange={setValues}
              onReset={reset}
              className="border-t border-border lg:border-t-0 lg:border-l"
            />
          )}
        </div>
      </DemoCell>
    </Section>
  )
}

function ControlsPanel({
  controls,
  values,
  inactive,
  onChange,
  onReset,
  className,
}: {
  controls: Control[]
  values: Values
  inactive: Set<string>
  onChange: (v: Values) => void
  onReset: () => void
  className?: string
}) {
  return (
    <div className={cn("flex flex-col gap-md p-md", className)}>
      <div className="flex items-center justify-between gap-sm">
        <p className="text-sm font-medium text-text-primary">Props</p>
        <Button type="button" variant="secondary" size="sm" onClick={onReset}>
          Reset
        </Button>
      </div>
      <ul className="flex flex-col gap-md">
        {controls.map((c) => {
          const current = values[c.name]
          const dirty = current !== c.default
          const disabled = inactive.has(c.name)
          return (
            <li key={c.name} className="flex items-center justify-between gap-md">
              <span className="flex min-w-0 items-center gap-sm text-sm text-text-secondary">
                {dirty && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-accent" />}
                <span className="truncate font-mono">{c.name}</span>
              </span>
              <ControlInput
                control={c}
                value={current}
                disabled={disabled}
                onChange={(v) => onChange({ ...values, [c.name]: v })}
              />
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function ControlInput({
  control,
  value,
  disabled,
  onChange,
}: {
  control: Control
  value: string | boolean
  disabled: boolean
  onChange: (v: string | boolean) => void
}) {
  // sm, like the Select and Input next to it.
  if (control.kind === "switch") {
    return (
      <Switch size="sm" aria-label={control.name} disabled={disabled} checked={value === true} onCheckedChange={onChange} />
    )
  }

  if (control.kind === "select") {
    // Prop values are code, so they are mono. A value with a human label (Monday, 8 px) shows the label in the UI font;
    // the value and the printed code stay the prop value.
    const label = (option: string) => control.labels?.[option]
    return (
      <Select value={String(value)} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger size="sm" aria-label={control.name} className={cn("max-w-[160px]", !label(String(value)) && "font-mono")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {control.options.map((option) => (
            <SelectItem key={option} value={option} className={cn(!label(option) && "font-mono")}>
              {label(option) ?? option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }

  return (
    <Input
      size="sm"
      aria-label={control.name}
      disabled={disabled}
      value={String(value)}
      onChange={(e) => onChange(e.target.value)}
      className="max-w-[160px]"
    />
  )
}

function ExamplesSection({ spec }: { spec: ComponentSpec }) {
  return (
    <Section id="examples" className="gap-xl">
      {spec.examples.map((example) => (
        <ExampleCard key={example.title} title={example.title} description={example.description} code={example.code} />
      ))}
    </Section>
  )
}

function ExampleCard({ title, description, code }: { title: string; description?: string; code: string }) {
  const tree = React.useMemo(() => parseJsx(code), [code])
  const id = exampleId(title)
  return (
    <div className="flex flex-col gap-md">
      <div className="flex flex-col gap-xs">
        <h3 id={id} className={cn(anchorClassName, "text-md font-medium text-text-primary")}>
          {title}
        </h3>
        {description && <p className="text-sm text-text-secondary">{description}</p>}
      </div>
      <DemoCell code={previewCode(tree)} labelledBy={id}>
        <div className="flex min-h-[120px] flex-wrap items-center justify-center gap-md p-xl">
          {/* Shown by state, an example (a toast) stays open, so it can be read next to its code. */}
          {renderJsx(tree, { components: scopeComponents, values: { ...exampleHandlers, open: true, setOpen: () => {} } })}
        </div>
      </DemoCell>
    </div>
  )
}

function AnatomySection({ spec }: { spec: ComponentSpec }) {
  const parts = Object.entries(spec.anatomy)
  return (
    <Section id="anatomy">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border-strong font-mono text-xs text-text-tertiary">
              <th scope="col" className="py-sm pr-lg font-regular">
                Part
              </th>
              <th scope="col" className="py-sm font-regular">
                Description
              </th>
            </tr>
          </thead>
          <tbody>
            {parts.map(([part, description]) => (
              <tr key={part} className="border-b border-border">
                <td className="py-sm pr-lg font-mono text-text-primary">{part}</td>
                <td className="py-sm text-text-secondary">{description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  )
}

function PropsSection({ spec }: { spec: ComponentSpec }) {
  const rows = Object.entries(spec.props)
  const slots = Object.entries(spec.slots ?? {})
  return (
    <Section id="props">
      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border-strong font-mono text-xs text-text-tertiary">
                {["Name", "Type", "Values", "Default", "Description"].map((h) => (
                  <th key={h} scope="col" className="py-sm pr-lg font-regular">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([name, prop]) => (
                <tr key={name} className="border-b border-border align-top">
                  <td className="py-sm pr-lg font-mono text-text-primary">
                    {name}
                    {prop.required && <span className="text-text-tertiary"> required</span>}
                  </td>
                  <td className="py-sm pr-lg font-mono text-xs text-text-secondary">{prop.type}</td>
                  <td className="py-sm pr-lg font-mono text-xs text-text-secondary">{prop.values?.join(" | ") ?? "-"}</td>
                  <td className="py-sm pr-lg font-mono text-xs text-text-secondary">
                    {prop.default === undefined ? "-" : String(prop.default)}
                  </td>
                  <td className="py-sm text-text-secondary">
                    {prop.description}
                    {prop.platforms && <span className="text-text-tertiary"> Only on {prop.platforms.join(", ")}.</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {slots.length > 0 && (
        <div className="flex flex-col gap-sm">
          <h3 className="text-md font-medium text-text-primary">Slots</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-strong font-mono text-xs text-text-tertiary">
                  {["Name", "Required", "Description"].map((h) => (
                    <th key={h} scope="col" className="py-sm pr-lg font-regular">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {slots.map(([name, slot]) => (
                  <tr key={name} className="border-b border-border align-top">
                    <td className="py-sm pr-lg font-mono text-text-primary">{name}</td>
                    <td className="py-sm pr-lg font-mono text-xs text-text-secondary">{slot.required ? "yes" : "no"}</td>
                    <td className="py-sm text-text-secondary">{slot.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Section>
  )
}

function A11ySection({ spec }: { spec: ComponentSpec }) {
  const { role, keyboard, notes } = spec.a11y
  return (
    <Section id="a11y">
      <p className="text-sm text-text-secondary">
        Role: <code className="font-mono text-text-primary">{role}</code>
      </p>
      {keyboard.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border-strong font-mono text-xs text-text-tertiary">
                <th scope="col" className="py-sm pr-lg font-regular">
                  Keys
                </th>
                <th scope="col" className="py-sm font-regular">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {keyboard.map((row) => (
                <tr key={row.keys} className="border-b border-border">
                  <td className="py-sm pr-lg font-mono text-text-primary">{row.keys}</td>
                  <td className="py-sm text-text-secondary">{row.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {notes && notes.length > 0 && (
        <ul className="flex list-disc flex-col gap-sm pl-lg text-sm text-text-secondary">
          {notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
    </Section>
  )
}

function GuidelinesSection({ spec }: { spec: ComponentSpec }) {
  return (
    <Section id="guidelines">
      <div className="grid gap-lg md:grid-cols-2">
        <RuleCard kind="do" items={spec.guidelines?.do ?? []} />
        <RuleCard kind="dont" items={spec.guidelines?.dont ?? []} />
      </div>
    </Section>
  )
}

function RuleCard({ kind, items }: { kind: "do" | "dont"; items: string[] }) {
  if (!items.length) return null
  const Icon = kind === "do" ? CheckCircleIcon : XCircleIcon
  return (
    <div className={cn("flex flex-col gap-md rounded-container border p-lg", kind === "do" ? "border-border-success" : "border-border-danger")}>
      <h3 className="flex items-center gap-sm text-md font-medium text-text-primary">
        <Icon size={16} weight="regular" aria-hidden className={kind === "do" ? "text-text-success" : "text-text-danger"} />
        {kind === "do" ? "Do" : "Don't"}
      </h3>
      <ul className="flex list-disc flex-col gap-sm pl-lg text-sm text-text-secondary">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

function InstallSection({ name }: { name: string }) {
  return (
    <Section id="install" className="gap-sm">
      <CodeBlock code={`npx shadcn add ${registryItemUrl(name)}`} />
      <p className="text-sm text-text-secondary">
        This also adds <code className="font-mono">styles/werewolf.css</code>, the tokens every component uses, and any
        other component it needs. Import that file once in your root CSS, after{" "}
        <code className="font-mono">@import &quot;tailwindcss&quot;</code>, with a path relative to that CSS file (from{" "}
        <code className="font-mono">app/globals.css</code> it is{" "}
        <code className="font-mono">@import &quot;../styles/werewolf.css&quot;</code>).
      </p>
    </Section>
  )
}

function CodeBlock({ code }: { code: string }) {
  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-container border border-border bg-background-sunken p-lg pr-28 font-mono text-sm text-text-primary">
        <code>{code}</code>
      </pre>
      <CopyButton code={code} className="absolute top-md right-md" />
    </div>
  )
}

function CopyButton({ code, className }: { code: string; className?: string }) {
  const [copied, setCopied] = React.useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <Button type="button" variant="secondary" size="sm" onClick={copy} className={className}>
      {copied ? <CheckIcon size={16} weight="regular" /> : <CopyIcon size={16} weight="regular" />}
      {copied ? "Copied" : "Copy"}
    </Button>
  )
}
