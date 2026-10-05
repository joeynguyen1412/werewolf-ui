"use client"

import * as React from "react"

import { Button } from "@/registry/werewolf/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/registry/werewolf/ui/dialog"
import { cn } from "@/registry/werewolf/lib/utils"
import { Token } from "@/registry/werewolf/ui/token"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"

type Mode = "dark" | "light"
type TokenValues = Record<Mode, Record<string, string>>

const MODES: Mode[] = ["dark", "light"]

const EXAMPLE = `import {
  Dialog,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

<Dialog>
  <DialogTrigger asChild>
    <Button>Edit profile</Button>
  </DialogTrigger>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Edit profile</DialogTitle>
      <DialogDescription>Make changes to your profile here.</DialogDescription>
    </DialogHeader>
    <DialogFooter>
      <DialogClose asChild>
        <Button variant="secondary">Cancel</Button>
      </DialogClose>
      <Button>Save</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>`

export function DialogPlayground({ spec, values }: { spec: ComponentSpec; values: TokenValues }) {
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
        <div className="grid gap-lg md:grid-cols-2">
          {MODES.map((mode) => (
            <ThemePanel key={mode} mode={mode}>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>Edit profile</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Edit profile</DialogTitle>
                    <DialogDescription>Make changes to your profile here. Click save when you are done.</DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant="secondary">Cancel</Button>
                    </DialogClose>
                    <Button>Save</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </ThemePanel>
          ))}
        </div>
        <pre className="overflow-x-auto rounded-container border border-border bg-background-sunken p-lg font-mono text-sm text-text-primary">
          <code>{EXAMPLE}</code>
        </pre>
      </section>

      <TokenTable spec={spec} values={values} />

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

function ThemePanel({ mode, children }: { mode: Mode; children: React.ReactNode }) {
  return (
    <div data-theme={mode} className="flex min-h-48 flex-col items-start justify-center gap-lg rounded-container border border-border p-xl">
      <span className="font-mono text-xs text-text-tertiary">{mode}</span>
      {children}
    </div>
  )
}

function TokenTable({ spec, values }: { spec: ComponentSpec; values: TokenValues }) {
  const rows = bindingsFor(spec, {})
  return (
    <section aria-labelledby="tokens" className="flex flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h2 id="tokens" className="text-heading-3">Tokens</h2>
        <p className="text-sm text-text-secondary">Bindings from the spec across dialog parts.</p>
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
