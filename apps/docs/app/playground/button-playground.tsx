"use client"

import * as React from "react"
import { ArrowRightIcon, CheckIcon, CopyIcon, PlusIcon } from "@phosphor-icons/react"

import { Button } from "@/registry/werewolf/ui/button"
import { cn } from "@/registry/werewolf/lib/utils"
import { Token } from "@/registry/werewolf/ui/token"
import { bindingsFor, stateClasses, type ComponentSpec } from "@/lib/spec"

type Mode = "dark" | "light"
type TokenValues = Record<Mode, Record<string, string>>
type Selection = Record<string, string>
type IconPosition = "none" | "leading" | "trailing"

const MODES: Mode[] = ["dark", "light"]
const ICON_POSITIONS: IconPosition[] = ["none", "leading", "trailing"]
// DESIGN.md 9.1: icons are 16px in sm and md controls, 20px in lg. Always pass size and weight.
const iconSize = (size: string) => (size === "lg" ? 20 : 16)

/** Props the playground can toggle: every enum and boolean prop in the spec. */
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

function codeFor(spec: ComponentSpec, selection: Selection, label: string, icon: IconPosition) {
  const asChild = selection.asChild === "true"
  const disabled = selection.disabled === "true"
  const attrs: string[] = asChild ? ["asChild"] : []
  for (const { name, prop } of controllable(spec)) {
    const value = selection[name]
    if (name === "asChild" || value === String(prop.default)) continue
    if (asChild && (name === "disabled" || name === "type")) continue // moves to the child, or does not apply
    attrs.push(prop.type === "boolean" ? (value === "true" ? name : `${name}={false}`) : `${name}="${value}"`)
  }
  const iconName = icon === "leading" ? "PlusIcon" : "ArrowRightIcon"
  const iconTag = `<${iconName} size={${iconSize(selection.size)}} weight="regular" />`
  const body = [icon === "leading" && iconTag, label, icon === "trailing" && iconTag].filter(Boolean) as string[]
  const open = `<Button${attrs.map((a) => ` ${a}`).join("")}>`
  const inner = asChild
    ? [`  <a href="/docs"${disabled ? " aria-disabled" : ""}>`, ...body.map((l) => `    ${l}`), "  </a>"]
    : body.map((l) => `  ${l}`)
  const imports = [`import { Button } from "@/components/ui/button"`]
  if (icon !== "none") imports.push(`import { ${iconName} } from "@phosphor-icons/react"`)
  return [...imports, "", open, ...inner, "</Button>"].join("\n")
}

export function ButtonPlayground({ spec, values }: { spec: ComponentSpec; values: TokenValues }) {
  const [selection, setSelection] = React.useState<Selection>(() => initialSelection(spec))
  const [label, setLabel] = React.useState("Save changes")
  const [icon, setIcon] = React.useState<IconPosition>("none")
  const select = (name: string) => (value: string) => setSelection((s) => ({ ...s, [name]: value }))

  const variants = spec.props.variant?.values ?? []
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
          <Segmented label="icon" options={ICON_POSITIONS} value={icon} onChange={(v) => setIcon(v as IconPosition)} />
          <label className="flex flex-col gap-sm">
            <span className="font-mono text-xs text-text-tertiary">label</span>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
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
              <div className="flex flex-1 items-center justify-center pb-xl">
                <PreviewButton selection={selection} label={label} icon={icon} />
              </div>
            </ThemePanel>
          ))}
        </div>

        <CodeBlock code={codeFor(spec, selection, label, icon)} />
      </section>

      <section aria-labelledby="states" className="flex flex-col gap-xl">
        <div className="flex flex-col gap-xs">
          <h2 id="states" className="text-heading-3">States</h2>
          <p className="text-sm text-text-secondary">
            Hover, pressed and focus are shown statically here. The buttons in Try it react to the real mouse and keyboard.
          </p>
        </div>
        <div className="grid gap-lg xl:grid-cols-2">
          {MODES.map((mode) => (
            <ThemePanel key={mode} mode={mode}>
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border font-mono text-xs text-text-tertiary">
                    <th scope="col" className="py-sm pr-md font-regular">variant</th>
                    {spec.states.map((s) => (
                      <th key={s} scope="col" className="px-sm py-sm font-regular">{s}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {variants.map((variant) => (
                    <tr key={variant} className="border-b border-border last:border-b-0">
                      <th scope="row" className="py-md pr-md font-mono text-xs font-regular text-text-secondary">{variant}</th>
                      {spec.states.map((s) => (
                        <td key={s} className="px-sm py-md">
                          <Button
                            variant={variant as "solid"}
                            size="sm"
                            disabled={s === "disabled"}
                            tabIndex={s === "default" ? undefined : -1}
                            // Static look of each state from the spec, so all of them can be reviewed side by side.
                            className={s === "default" || s === "disabled" ? undefined : stateClasses(spec, { variant, size: "sm" }, s)}
                          >
                            {variant.startsWith("destructive") ? "Delete" : "Save"}
                          </Button>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex flex-wrap items-center gap-md border-t border-border pt-lg">
                <span className="font-mono text-xs text-text-tertiary">size</span>
                {sizes.map((size) => (
                  <Button key={size} variant={selection.variant as "solid"} size={size as "md"}>
                    <PlusIcon size={iconSize(size)} weight="regular" />
                    {size}
                  </Button>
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

function PreviewButton({ selection, label, icon }: { selection: Selection; label: string; icon: IconPosition }) {
  const disabled = selection.disabled === "true"
  const props = { variant: selection.variant as "solid", size: selection.size as "md" }
  const content = (
    <>
      {icon === "leading" && <PlusIcon size={iconSize(selection.size)} weight="regular" />}
      {label}
      {icon === "trailing" && <ArrowRightIcon size={iconSize(selection.size)} weight="regular" />}
    </>
  )
  if (selection.asChild === "true") {
    return (
      <Button asChild {...props}>
        <a href="#try" aria-disabled={disabled || undefined} onClick={(e) => e.preventDefault()}>
          {content}
        </a>
      </Button>
    )
  }
  return (
    <Button {...props} disabled={disabled} type={selection.type as "button"}>
      {content}
    </Button>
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
  const [copied, setCopied] = React.useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-container border border-border bg-background-sunken p-lg pr-28 font-mono text-sm text-text-primary">
        <code>{code}</code>
      </pre>
      <Button variant="secondary" size="sm" onClick={copy} className="absolute top-md right-md">
        {copied ? <CheckIcon size={16} weight="regular" /> : <CopyIcon size={16} weight="regular" />}
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  )
}

function TokenTable({ spec, selection, values }: { spec: ComponentSpec; selection: Selection; values: TokenValues }) {
  const rows = bindingsFor(spec, selection)
  return (
    <section aria-labelledby="tokens" className="flex flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h2 id="tokens" className="text-heading-3">Tokens</h2>
        <p className="text-sm text-text-secondary">
          Bindings from the spec for variant={selection.variant}, size={selection.size}, and the class that applies each one.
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
