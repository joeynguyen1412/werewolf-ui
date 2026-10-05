import type { Metadata } from "next"
import { CheckIcon, ProhibitIcon } from "@phosphor-icons/react/ssr"

import { cn } from "@/registry/werewolf/lib/utils"
import { Token } from "@/registry/werewolf/ui/token"
import { readTokenValues } from "@/lib/token-values"
import { MotionDemo } from "./motion-demo"

export const metadata: Metadata = { title: "Tokens · Werewolf docs" }

type Mode = "dark" | "light"
const MODES: Mode[] = ["dark", "light"]

// Built token values, only to print them next to the names. Styling never reads them.
// Literal class strings so Tailwind sees them.
const SPACING = [
  ["spacing-xs", "p-xs gap-xs"],
  ["spacing-sm", "p-sm gap-sm"],
  ["spacing-md", "p-md gap-md"],
  ["spacing-lg", "p-lg gap-lg"],
  ["spacing-xl", "p-xl gap-xl"],
  ["spacing-2xl", "p-2xl gap-2xl"],
  ["spacing-3xl", "p-3xl gap-3xl"],
  ["spacing-4xl", "p-4xl gap-4xl"],
] as const
const RADIUS = [
  ["radius-inner", "rounded-inner"],
  ["radius-element", "rounded-element"],
  ["radius-container", "rounded-container"],
  ["radius-page", "rounded-page"],
  ["radius-full", "rounded-full"],
] as const
const SHADOWS = [
  ["shadow-low", "shadow-low"],
  ["shadow-med", "shadow-med"],
  ["shadow-high", "shadow-high"],
] as const
const BLURS = [
  ["blur-sm", "backdrop-blur-sm"],
  ["blur-md", "backdrop-blur-md"],
  ["blur-lg", "backdrop-blur-lg"],
] as const
const SOLIDS = [
  { name: "accent", fill: "bg-accent text-text-on-accent", hover: "overlay-hover-on-accent", pressed: "overlay-pressed-on-accent" },
  { name: "danger", fill: "bg-danger text-text-on-danger", hover: "overlay-hover-on-danger", pressed: "overlay-pressed-on-danger" },
  { name: "success", fill: "bg-success text-text-on-success", hover: "overlay-hover-on-success", pressed: "overlay-pressed-on-success" },
  { name: "warning", fill: "bg-warning text-text-on-warning", hover: "overlay-hover-on-warning", pressed: "overlay-pressed-on-warning" },
  { name: "surface", fill: "bg-background-surface text-text-primary border border-border", hover: "overlay-hover", pressed: "overlay-pressed" },
  { name: "danger soft", fill: "bg-background-danger text-text-danger", hover: "overlay-hover", pressed: "overlay-pressed" },
]
// Busy content behind blur and glass. Solids carry no text, as the color rules require.
const BACKDROP = ["bg-red", "bg-blue", "bg-yellow", "bg-teal", "bg-purple", "bg-green", "bg-orange", "bg-accent"]

const NEW_TOKENS = [
  "color-background-disabled",
  "color-icon-disabled",
  "color-background-glass",
  "color-border-glass",
  ...["accent", "danger", "success", "warning"].flatMap((s) => [`color-overlay-hover-on-${s}`, `color-overlay-pressed-on-${s}`]),
  "outline-width-focus-ring",
  "outline-offset-focus-ring",
  ...SPACING.map(([t]) => t),
  "duration-fast",
  "duration-medium",
  "duration-slow",
  "ease-standard",
  "ease-enter",
  "ease-exit",
  "scale-pressed",
  ...BLURS.map(([t]) => t),
]

export default function TokensPage() {
  const values = { dark: readTokenValues("dark"), light: readTokenValues("light") }
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-3xl px-xl py-2xl">
      <header className="flex flex-col gap-md border-b border-border pb-2xl">
        <h1 className="text-heading-1">Tokens</h1>
        <p className="max-w-prose text-body text-text-secondary">
          Spacing, radius, border and focus ring, motion, effects, and the state colors for disabled controls and solids.
          Colors are shown in both modes; sizes and motion are the same in both.
        </p>
      </header>

      <Section title="Spacing" note={<>Padding, gaps and margins: <code className="font-mono text-text-primary">p-md</code>, <code className="font-mono text-text-primary">px-lg</code>, <code className="font-mono text-text-primary">gap-sm</code>, <code className="font-mono text-text-primary">m-xl</code>, <code className="font-mono text-text-primary">space-y-xs</code>, <code className="font-mono text-text-primary">top-md</code>. Tailwind's numeric scale still works for widths and heights.</>}>
        <div className="flex flex-col gap-sm">
          {SPACING.map(([token, cls]) => (
            <div key={token} className="flex items-center gap-lg">
              <span className="w-36"><Token className="font-mono">{token}</Token></span>
              <code className="w-28 font-mono text-xs text-text-tertiary">{cls.split(" ")[0]}</code>
              <span className="w-12 font-mono text-xs text-text-secondary">{values.dark[token]}</span>
              <span className="h-4 rounded-inner bg-accent" style={{ width: `var(--${token})` }} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Radius" note={<>Set by <Token className="font-mono">seed.radius-base</Token>. Nest smaller inside larger: inner in element, element in container.</>}>
        <div className="flex flex-wrap gap-xl">
          {RADIUS.map(([token, cls]) => (
            <div key={token} className="flex flex-col items-center gap-sm">
              <span className={cn("size-16 border border-border-strong bg-background-surface", cls)} />
              <Token className="font-mono">{token}</Token>
              <code className="font-mono text-xs text-text-secondary">{cls}</code>
              <span className="font-mono text-xs text-text-tertiary">{values.dark[token]}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Border and focus ring" note={<><code className="font-mono text-text-primary">border</code> is <Token className="font-mono">border-width</Token>. <code className="font-mono text-text-primary">focus-visible:focus-ring</code> sets <Token className="font-mono">outline-width-focus-ring</Token>, <Token className="font-mono">outline-offset-focus-ring</Token> and <Token className="font-mono">color-focus-ring</Token> in one class.</>}>
        <Modes>
          <div className="flex flex-wrap items-center gap-xl">
            <span className="flex h-element-md items-center rounded-element border border-border px-lg text-sm text-text-secondary">border</span>
            <span className="flex h-element-md items-center rounded-element border border-border-strong px-lg text-sm text-text-secondary">border-border-strong</span>
            <span className="focus-ring flex h-element-md items-center rounded-element border border-border px-lg text-sm text-text-secondary">focus-ring</span>
          </div>
        </Modes>
      </Section>

      <Section title="Motion" note={<><Token className="font-mono">duration-fast</Token> for state changes in place, <Token className="font-mono">duration-medium</Token> for menus and popovers, <Token className="font-mono">duration-slow</Token> for dialogs and sheets. <Token className="font-mono">ease-enter</Token> for things arriving, <Token className="font-mono">ease-exit</Token> for things leaving.</>}>
        <MotionDemo />
      </Section>

      <Section title="Shadow" note="Floating layers only. Cards on the page use a border.">
        <Modes>
          <div className="grid grid-cols-3 gap-lg">
            {SHADOWS.map(([token, cls]) => (
              <div key={token} className={cn("flex h-24 items-end rounded-container border border-border bg-background-raised p-md", cls)}>
                <code className="font-mono text-xs text-text-secondary">{cls}</code>
              </div>
            ))}
          </div>
        </Modes>
      </Section>

      <Section title="Blur and glass" note={<>Glass: <code className="font-mono text-text-primary">bg-background-glass backdrop-blur-lg border border-border-glass shadow-med</code>. Its alpha is solved so primary text keeps 7:1 and secondary 4.5:1 over any backdrop.</>}>
        <Modes>
          <div className="relative overflow-hidden rounded-container border border-border p-lg">
            <div aria-hidden className="grid grid-cols-8 gap-sm">
              {[...BACKDROP, ...BACKDROP.slice().reverse(), ...BACKDROP].map((c, i) => (
                <span key={i} className={cn("h-12 rounded-inner", c)} />
              ))}
            </div>
            <div className="absolute inset-x-lg top-lg flex gap-sm">
              {BLURS.map(([token, cls]) => (
                <span key={token} className={cn("flex h-12 flex-1 items-center justify-center rounded-element border border-border-glass", cls)}>
                  <code className="rounded-inner bg-background-glass px-xs font-mono text-xs text-text-primary">{cls}</code>
                </span>
              ))}
            </div>
            <div className="absolute bottom-md left-2xl w-72 rounded-container border border-border-glass bg-background-glass p-lg shadow-med backdrop-blur-lg">
              <p className="font-medium text-text-primary">Glass panel</p>
              <p className="text-sm text-text-secondary">Secondary text stays readable over anything behind it.</p>
            </div>
          </div>
        </Modes>
      </Section>

      <Section title="Hover, pressed and disabled" note="Accent and status solids get their own hover and pressed layers (overlay-hover-on-accent, ...). Neutral fills keep overlay-hover and overlay-pressed.">
        <Modes>
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border font-mono text-xs text-text-tertiary">
                {["fill", "default", "hover", "pressed"].map((h) => (
                  <th key={h} scope="col" className="py-sm pr-md font-regular">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SOLIDS.map((s) => (
                <tr key={s.name} className="border-b border-border">
                  <th scope="row" className="py-sm pr-md font-mono text-xs font-regular text-text-secondary">{s.name}</th>
                  {["", s.hover, s.pressed].map((layer, i) => (
                    <td key={i} className="py-sm pr-md">
                      <span className={cn("flex h-element-sm items-center gap-xs rounded-element px-md text-sm font-medium", s.fill, layer)}>
                        <CheckIcon size={16} weight="regular" />
                        {["Default", "Hover", "Pressed"][i]}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <th scope="row" className="py-sm pr-md font-mono text-xs font-regular text-text-secondary">disabled</th>
                <td className="py-sm pr-md" colSpan={3}>
                  <span className="inline-flex h-element-sm items-center gap-xs rounded-element bg-background-disabled px-md text-sm font-medium text-text-disabled">
                    <ProhibitIcon size={16} weight="regular" className="text-icon-disabled" />
                    Disabled
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </Modes>
      </Section>

      <Section title="New tokens" note="Added in this round, with their built values.">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border-strong font-mono text-xs text-text-tertiary">
                {["token", "dark", "light"].map((h) => (
                  <th key={h} scope="col" className="py-sm pr-lg font-regular">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {NEW_TOKENS.map((token) => (
                <tr key={token} className="border-b border-border">
                  <td className="py-sm pr-lg whitespace-nowrap">
                    <Token swatch={token.startsWith("color-") ? `var(--${token})` : undefined} className="font-mono">{token}</Token>
                  </td>
                  {MODES.map((mode) => (
                    <td key={mode} className="py-sm pr-lg">
                      <span className="flex items-center gap-sm font-mono text-xs text-text-secondary">
                        {token.startsWith("color-") && (
                          <span data-theme={mode} className="inline-flex rounded-inner border border-border">
                            <span className="size-4 rounded-inner" style={{ backgroundColor: `var(--${token})` }} />
                          </span>
                        )}
                        {values[mode][token]}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </main>
  )
}

function Section({ title, note, children }: { title: string; note: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h2 className="text-heading-3">{title}</h2>
        <p className="max-w-prose text-sm leading-5 text-text-secondary">{note}</p>
      </div>
      {children}
    </section>
  )
}

function Modes({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid gap-lg lg:grid-cols-2">
      {MODES.map((mode) => (
        <div key={mode} data-theme={mode} className="flex flex-col gap-lg rounded-container border border-border p-xl">
          <span className="font-mono text-xs text-text-tertiary">{mode}</span>
          {children}
        </div>
      ))}
    </div>
  )
}
