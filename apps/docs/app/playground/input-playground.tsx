"use client"

import * as React from "react"
import { MagnifyingGlassIcon } from "@phosphor-icons/react"

import { Input } from "@/registry/werewolf/ui/input"
import { cn } from "@/registry/werewolf/lib/utils"
import { Token } from "@/registry/werewolf/ui/token"
import { bindingsFor, stateClasses, type ComponentSpec } from "@/lib/spec"

type Mode = "dark" | "light"
type TokenValues = Record<Mode, Record<string, string>>
type Selection = Record<string, string>

const MODES: Mode[] = ["dark", "light"]

function controllable(spec: ComponentSpec) {
  return Object.entries(spec.props).flatMap(([name, prop]) => {
    if (prop.type === "enum" && prop.values) return [{ name, prop, options: prop.values }]
    if (prop.type === "boolean") return [{ name, prop, options: ["false", "true"] }]
    return []
  })
}

function initialSelection(spec: ComponentSpec): Selection {
  return Object.fromEntries(controllable(spec).map(({ name, prop, options }) => [name, String(prop.default ?? options[0])]))
}

function codeFor(spec: ComponentSpec, selection: Selection, placeholder: string, invalid: boolean) {
  const disabled = selection.disabled === "true"
  const attrs: string[] = []
  for (const { name, prop } of controllable(spec)) {
    const value = selection[name]
    if (value === String(prop.default)) continue
    attrs.push(prop.type === "boolean" ? (value === "true" ? name : `${name}={false}`) : `${name}="${value}"`)
  }
  if (invalid) attrs.push("aria-invalid")
  if (placeholder) attrs.push(`placeholder="${placeholder}"`)
  return [`import { Input } from "@/components/ui/input"`, "", `<Input${attrs.map((a) => ` ${a}`).join("")} />`].join("\n")
}

export function InputPlayground({ spec, values }: { spec: ComponentSpec; values: TokenValues }) {
  const [selection, setSelection] = React.useState<Selection>(() => initialSelection(spec))
  const [placeholder, setPlaceholder] = React.useState("Search projects")
  const [invalid, setInvalid] = React.useState(false)
  const select = (name: string) => (value: string) => setSelection((s) => ({ ...s, [name]: value }))
  const sizes = spec.props.size?.values ?? []

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-3xl px-xl py-2xl">
      <header className="flex flex-col gap-lg border-b border-border pb-2xl">
        <p className="flex items-center gap-sm font-mono text-xs text-text-tertiary">
          werewolf-ui / playground
          <span className="rounded-inner border border-border-gray bg-background-gray px-xs text-text-gray">{spec.status}</span>
        </p>
        <h1 className="text-heading-1">{spec.title}</h1>
        <p className="max-w-prose text-body text-text-secondary">{spec.description}</p>
        <p className="text-sm text-text-secondary">
          Spec <code className="font-mono text-text-primary">components/{spec.name}.spec.json</code>, registry item{" "}
          <a className="font-mono text-text-accent underline underline-offset-2" href={`/r/${spec.name}.json`}>
            /r/{spec.name}.json
          </a>
        </p>
      </header>

      <section aria-labelledby="try" className="flex flex-col gap-xl">
        <h2 id="try" className="text-heading-3">Try it</h2>
        <div className="flex flex-wrap items-end gap-xl">
          {controllable(spec).map(({ name, options }) => (
            <Segmented key={name} label={name} options={options} value={selection[name]} onChange={select(name)} />
          ))}
          <Segmented
            label="invalid"
            options={["false", "true"]}
            value={invalid ? "true" : "false"}
            onChange={(v) => setInvalid(v === "true")}
          />
          <label className="flex flex-col gap-sm">
            <span className="font-mono text-xs text-text-tertiary">placeholder</span>
            <input
              value={placeholder}
              onChange={(e) => setPlaceholder(e.target.value)}
              className={cn(
                "h-element-md w-56 rounded-element border border-border bg-background-sunken px-md text-input text-text-primary",
                "outline-hidden transition-[color,background-color,border-color] duration-fast ease-standard hover:border-border-strong",
                "focus-visible:focus-ring"
              )}
            />
          </label>
        </div>

        <div className="grid gap-lg md:grid-cols-2">
          {MODES.map((mode) => (
            <ThemePanel key={mode} mode={mode} className="min-h-48">
              <div className="flex flex-1 flex-col items-stretch justify-center gap-lg pb-xl">
                <label className="flex flex-col gap-sm">
                  <span className="text-sm text-text-secondary">Project name</span>
                  <Input
                    size={selection.size as "md"}
                    type={selection.type as "text"}
                    disabled={selection.disabled === "true"}
                    readOnly={selection.readOnly === "true"}
                    aria-invalid={invalid || undefined}
                    placeholder={placeholder}
                  />
                </label>
                <label className="flex flex-col gap-sm">
                  <span className="text-sm text-text-secondary">With leading icon (layout only)</span>
                  <span className="relative">
                    <MagnifyingGlassIcon
                      size={16}
                      weight="regular"
                      className="pointer-events-none absolute top-1/2 left-md z-10 -translate-y-1/2 text-icon-secondary"
                    />
                    <Input
                      size={selection.size as "md"}
                      disabled={selection.disabled === "true"}
                      readOnly={selection.readOnly === "true"}
                      aria-invalid={invalid || undefined}
                      placeholder={placeholder}
                      className="pl-3xl"
                    />
                  </span>
                </label>
              </div>
            </ThemePanel>
          ))}
        </div>

        <CodeBlock code={codeFor(spec, selection, placeholder, invalid)} />
      </section>

      <section aria-labelledby="states" className="flex flex-col gap-xl">
        <div className="flex flex-col gap-xs">
          <h2 id="states" className="text-heading-3">States</h2>
          <p className="text-sm text-text-secondary">
            Hover, focus and invalid are shown statically here. The fields in Try it react to the real mouse and keyboard.
          </p>
        </div>
        <div className="grid gap-lg xl:grid-cols-2">
          {MODES.map((mode) => (
            <ThemePanel key={mode} mode={mode}>
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border font-mono text-xs text-text-tertiary">
                    <th scope="col" className="py-sm pr-md font-regular">state</th>
                    <th scope="col" className="px-sm py-sm font-regular">preview</th>
                  </tr>
                </thead>
                <tbody>
                  {spec.states.map((s) => (
                    <tr key={s} className="border-b border-border last:border-b-0">
                      <th scope="row" className="py-md pr-md font-mono text-xs font-regular text-text-secondary">{s}</th>
                      <td className="px-sm py-md">
                        <Input
                          size="sm"
                          disabled={s === "disabled"}
                          readOnly={s === "readonly"}
                          aria-invalid={s === "invalid" || undefined}
                          tabIndex={s === "default" ? undefined : -1}
                          placeholder={s}
                          className={["default", "disabled", "readonly", "invalid"].includes(s) ? undefined : stateClasses(spec, { size: "sm" }, s)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex flex-wrap items-center gap-md border-t border-border pt-lg">
                <span className="font-mono text-xs text-text-tertiary">size</span>
                {sizes.map((size) => (
                  <Input key={size} size={size as "md"} placeholder={size} className="w-36" />
                ))}
              </div>
            </ThemePanel>
          ))}
        </div>
      </section>

      <TokenTable spec={spec} selection={selection} values={values} />

      <section aria-labelledby="a11y" className="grid gap-2xl md:grid-cols-2">
        <div className="flex flex-col gap-md">
          <h2 id="a11y" className="text-heading-3">Accessibility</h2>
          <ul className="flex flex-col gap-sm text-sm text-text-secondary">
            {spec.a11y.keyboard.map((k) => (
              <li key={k.keys}>
                <kbd className="rounded-inner border border-border bg-background-sunken px-xs font-mono text-xs text-text-primary">{k.keys}</kbd>{" "}
                {k.action}
              </li>
            ))}
            {spec.a11y.notes?.map((n) => <li key={n}>{n}</li>)}
          </ul>
        </div>
        <div className="flex flex-col gap-md">
          <h2 className="text-heading-3">Guidelines</h2>
          <ul className="flex flex-col gap-sm text-sm text-text-secondary">
            {spec.guidelines?.do?.map((g) => (
              <li key={g}><span className="font-medium text-text-success">Do</span> {g}</li>
            ))}
            {spec.guidelines?.dont?.map((g) => (
              <li key={g}><span className="font-medium text-text-danger">Don&apos;t</span> {g}</li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  )
}

function ThemePanel({ mode, className, children }: { mode: Mode; className?: string; children: React.ReactNode }) {
  return (
    <div data-theme={mode} className={cn("flex flex-col gap-lg rounded-container border border-border p-xl", className)}>
      <span className="font-mono text-xs text-text-tertiary">{mode}</span>
      {children}
    </div>
  )
}

function Segmented({ label, options, value, onChange }: { label: string; options: readonly string[]; value: string; onChange: (v: string) => void }) {
  const name = React.useId()
  return (
    <fieldset className="flex flex-col gap-sm">
      <legend className="mb-sm font-mono text-xs text-text-tertiary">{label}</legend>
      <div className="inline-flex gap-xs rounded-element border border-border bg-background-sunken p-xs">
        {options.map((option) => (
          <label key={option}>
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              className="peer sr-only"
            />
            <span
              className={cn(
                "flex h-element-sm cursor-pointer items-center rounded-inner px-md font-mono text-sm text-text-secondary",
                "transition-[color,background-color] duration-fast ease-standard hover:text-text-primary",
                "peer-checked:bg-background-raised peer-checked:text-text-primary peer-checked:shadow-low",
                "peer-focus-visible:focus-ring"
              )}
            >
              {option}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function CodeBlock({ code }: { code: string }) {
  return (
    <pre className="overflow-x-auto rounded-container border border-border bg-background-sunken p-lg font-mono text-sm text-text-primary">
      <code>{code}</code>
    </pre>
  )
}

function TokenTable({ spec, selection, values }: { spec: ComponentSpec; selection: Selection; values: TokenValues }) {
  const rows = bindingsFor(spec, selection)
  return (
    <section aria-labelledby="tokens" className="flex flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h2 id="tokens" className="text-heading-3">Tokens</h2>
        <p className="text-sm text-text-secondary">
          Bindings from the spec for size={selection.size}, and the class that applies each one.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border-strong font-mono text-xs text-text-tertiary">
              {["scope", "part", "property", "token", "class", "dark", "light"].map((h) => (
                <th key={h} scope="col" className="py-sm pr-lg font-regular">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.scope}-${r.part}-${r.property}`} className="border-b border-border">
                <td className="py-sm pr-lg font-mono text-xs text-text-secondary">{r.scope}</td>
                <td className="py-sm pr-lg text-text-secondary">{r.part}</td>
                <td className="py-sm pr-lg whitespace-nowrap text-text-secondary">{r.property}</td>
                <td className="py-sm pr-lg whitespace-nowrap"><Token swatch={r.token.startsWith("color-") ? `var(--${r.token})` : undefined}>{r.token}</Token></td>
                <td className="py-sm pr-lg font-mono text-xs whitespace-nowrap text-text-secondary">{r.className}</td>
                {MODES.map((mode) => (
                  <td key={mode} className="py-sm pr-lg">
                    <span className="flex items-center gap-sm font-mono text-xs text-text-secondary">
                      {r.token.startsWith("color-") && (
                        <span data-theme={mode} className="inline-flex rounded-inner border border-border">
                          <span className="size-4 rounded-inner" style={{ backgroundColor: `var(--${r.token})` }} />
                        </span>
                      )}
                      {values[mode][r.token]}
                    </span>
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
