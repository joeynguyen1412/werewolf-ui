"use client"

import * as React from "react"
import { CheckIcon, CopyIcon } from "@phosphor-icons/react"

import { Button } from "@/registry/werewolf/ui/button"
import { Input } from "@/registry/werewolf/ui/input"
import { Token } from "@/registry/werewolf/ui/token"
import { cn } from "@/registry/werewolf/lib/utils"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { namesIn, parseJsx, printJsx, renderJsx } from "@/lib/jsx-lite"
import { importsFor, scopeComponents } from "@/lib/example-scope"
import {
  controlsFor,
  defaultValues,
  hasPreview,
  inactiveControls,
  previewCode,
  previewTree,
  type Control,
  type Values,
} from "@/lib/previews"

type TokenValues = { dark: Record<string, string>; light: Record<string, string> }

export function ComponentDoc({
  spec,
  values,
}: {
  spec: ComponentSpec
  values: TokenValues
}) {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-3xl px-xl py-2xl">
      <header className="flex flex-col gap-md">
        <h1 className="text-heading-1">{spec.title}</h1>
        <p className="max-w-prose text-body text-text-secondary">{spec.description}</p>
      </header>

      {hasPreview(spec.name) && <PreviewSection spec={spec} />}
      <ExamplesSection spec={spec} />
      <AnatomySection spec={spec} />
      <PropsSection spec={spec} />
      <A11ySection spec={spec} />
      <GuidelinesSection spec={spec} />
      <TokensSection spec={spec} values={values} />
      <InstallSection name={spec.name} />
    </main>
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

  const reset = () => setValues(defaults)

  return (
    <section aria-labelledby="preview" className="flex flex-col gap-lg">
      <h2 id="preview" className="text-heading-3">
        Preview
      </h2>
      <div className="grid gap-lg lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[240px] items-center justify-center rounded-container border border-border bg-background-page p-xl">
          {renderJsx(tree, { components: scopeComponents, values: { open, setOpen } })}
        </div>
        <ControlsPanel controls={controls} values={values} inactive={inactive} onChange={setValues} onReset={reset} />
      </div>
      <CodeBlock code={code} />
    </section>
  )
}

function ControlsPanel({
  controls,
  values,
  inactive,
  onChange,
  onReset,
}: {
  controls: Control[]
  values: Values
  inactive: Set<string>
  onChange: (v: Values) => void
  onReset: () => void
}) {
  return (
    <div className="flex flex-col gap-md rounded-container border border-border p-md">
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
  if (control.kind === "switch") {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={value === true}
        aria-label={control.name}
        disabled={disabled}
        onClick={() => onChange(!(value === true))}
        className={cn(
          "relative h-element-sm w-10 shrink-0 rounded-full border border-border-control bg-background-sunken",
          "outline-hidden transition-[background-color,border-color] duration-fast ease-standard focus-visible:focus-ring",
          "aria-checked:border-transparent aria-checked:bg-accent",
          "disabled:pointer-events-none disabled:opacity-50"
        )}
      >
        <span
          aria-hidden
          className={cn(
            "absolute top-1/2 left-xs size-4 -translate-y-1/2 rounded-full bg-background-raised shadow-low",
            "transition-transform duration-fast ease-standard",
            value === true && "translate-x-4"
          )}
        />
      </button>
    )
  }

  if (control.kind === "select" && control.options.length <= 4) {
    return (
      <div
        role="radiogroup"
        aria-label={control.name}
        className={cn("inline-flex max-w-[160px] flex-wrap justify-end gap-xs rounded-element border border-border bg-background-sunken p-xs", disabled && "opacity-50")}
      >
        {control.options.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={value === option}
            disabled={disabled}
            onClick={() => onChange(option)}
            className={cn(
              "h-element-sm rounded-inner px-sm font-mono text-xs text-text-secondary",
              "outline-hidden transition-[color,background-color] duration-fast ease-standard focus-visible:focus-ring",
              "aria-checked:bg-background-raised aria-checked:text-text-primary aria-checked:shadow-low",
              "disabled:pointer-events-none"
            )}
          >
            {option}
          </button>
        ))}
      </div>
    )
  }

  if (control.kind === "select") {
    return (
      <select
        aria-label={control.name}
        disabled={disabled}
        value={String(value)}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-element-sm max-w-[160px] rounded-element border border-border-control bg-background-sunken px-sm font-mono text-sm text-text-primary",
          "outline-hidden focus-visible:focus-ring disabled:opacity-50"
        )}
      >
        {control.options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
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
    <section aria-labelledby="examples" className="flex flex-col gap-xl">
      <h2 id="examples" className="text-heading-3">
        Examples
      </h2>
      {spec.examples.map((example) => (
        <ExampleCard key={example.title} title={example.title} description={example.description} code={example.code} />
      ))}
    </section>
  )
}

function ExampleCard({ title, description, code }: { title: string; description?: string; code: string }) {
  const tree = React.useMemo(() => parseJsx(code), [code])
  const [open, setOpen] = React.useState(false)
  return (
    <div className="flex flex-col gap-md">
      <div className="flex flex-col gap-xs">
        <h3 className="text-md font-medium text-text-primary">{title}</h3>
        {description && <p className="text-sm text-text-secondary">{description}</p>}
      </div>
      <div className="flex min-h-[120px] flex-wrap items-center justify-center gap-md rounded-container border border-border bg-background-page p-xl">
        {renderJsx(tree, { components: scopeComponents, values: { open, setOpen } })}
      </div>
      <CodeBlock code={[...importsFor(namesIn(tree)), "", printJsx(tree)].join("\n")} />
    </div>
  )
}

function AnatomySection({ spec }: { spec: ComponentSpec }) {
  const parts = Object.entries(spec.anatomy)
  if (!parts.length) return null
  return (
    <section aria-labelledby="anatomy" className="flex flex-col gap-lg">
      <h2 id="anatomy" className="text-heading-3">
        Anatomy
      </h2>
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
    </section>
  )
}

function PropsSection({ spec }: { spec: ComponentSpec }) {
  const rows = Object.entries(spec.props)
  if (!rows.length) return null
  return (
    <section aria-labelledby="props" className="flex flex-col gap-lg">
      <h2 id="props" className="text-heading-3">
        Props
      </h2>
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
                <td className="py-sm pr-lg font-mono text-text-primary">{name}</td>
                <td className="py-sm pr-lg font-mono text-xs text-text-secondary">{prop.type}</td>
                <td className="py-sm pr-lg font-mono text-xs text-text-secondary">{prop.values?.join(" | ") ?? "—"}</td>
                <td className="py-sm pr-lg font-mono text-xs text-text-secondary">
                  {prop.default === undefined ? "—" : String(prop.default)}
                </td>
                <td className="py-sm text-text-secondary">{prop.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function A11ySection({ spec }: { spec: ComponentSpec }) {
  const { role, keyboard, notes } = spec.a11y
  return (
    <section aria-labelledby="a11y" className="flex flex-col gap-lg">
      <h2 id="a11y" className="text-heading-3">
        Accessibility
      </h2>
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
    </section>
  )
}

function GuidelinesSection({ spec }: { spec: ComponentSpec }) {
  const dos = spec.guidelines?.do ?? []
  const donts = spec.guidelines?.dont ?? []
  if (!dos.length && !donts.length) return null
  return (
    <section aria-labelledby="guidelines" className="flex flex-col gap-lg">
      <h2 id="guidelines" className="text-heading-3">
        Do and don&apos;t
      </h2>
      <div className="grid gap-lg md:grid-cols-2">
        {dos.length > 0 && (
          <div className="flex flex-col gap-sm rounded-container border border-border p-lg">
            <h3 className="text-sm font-medium text-text-primary">Do</h3>
            <ul className="flex list-disc flex-col gap-sm pl-lg text-sm text-text-secondary">
              {dos.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
        )}
        {donts.length > 0 && (
          <div className="flex flex-col gap-sm rounded-container border border-border p-lg">
            <h3 className="text-sm font-medium text-text-primary">Don&apos;t</h3>
            <ul className="flex list-disc flex-col gap-sm pl-lg text-sm text-text-secondary">
              {donts.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}

function TokensSection({ spec, values }: { spec: ComponentSpec; values: TokenValues }) {
  const enumDefaults = Object.fromEntries(
    Object.entries(spec.props)
      .filter(([, p]) => p.type === "enum")
      .map(([k, p]) => [k, String(p.default ?? p.values?.[0] ?? "")])
  )
  const rows = bindingsFor(spec, enumDefaults)
  if (!rows.length) return null
  return (
    <section aria-labelledby="tokens" className="flex flex-col gap-lg">
      <h2 id="tokens" className="text-heading-3">
        Tokens
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border-strong font-mono text-xs text-text-tertiary">
              {["scope", "part", "property", "token", "class", "dark", "light"].map((h) => (
                <th key={h} scope="col" className="py-sm pr-lg font-regular">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.scope}-${r.part}-${r.property}`} className="border-b border-border">
                <td className="py-sm pr-lg font-mono text-xs text-text-secondary">{r.scope}</td>
                <td className="py-sm pr-lg text-text-secondary">{r.part}</td>
                <td className="py-sm pr-lg whitespace-nowrap text-text-secondary">{r.property}</td>
                <td className="py-sm pr-lg whitespace-nowrap">
                  <Token swatch={r.token.startsWith("color-") ? `var(--${r.token})` : undefined} className="font-mono">{r.token}</Token>
                </td>
                <td className="py-sm pr-lg font-mono text-xs whitespace-nowrap text-text-secondary">{r.className}</td>
                {(["dark", "light"] as const).map((mode) => (
                  <td key={mode} className="py-sm pr-lg font-mono text-xs text-text-secondary">
                    {values[mode][r.token] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function InstallSection({ name }: { name: string }) {
  return (
    <section aria-labelledby="install" className="flex flex-col gap-sm">
      <h2 id="install" className="text-heading-3">
        Install
      </h2>
      <CodeBlock code={`npx shadcn add @werewolf/${name}`} />
      <p className="text-sm text-text-secondary">
        Needs the <code className="font-mono">@werewolf</code> registry in your{" "}
        <code className="font-mono">components.json</code>. The registry only runs locally for now.
      </p>
    </section>
  )
}

function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = React.useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-container border border-border bg-background-sunken p-lg pr-28 font-mono text-sm text-text-primary">
        <code>{code}</code>
      </pre>
      <Button type="button" variant="secondary" size="sm" onClick={copy} className="absolute top-md right-md">
        {copied ? <CheckIcon size={16} weight="regular" /> : <CopyIcon size={16} weight="regular" />}
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  )
}
