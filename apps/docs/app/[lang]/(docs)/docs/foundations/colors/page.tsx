import type { Metadata } from "next"
import { CheckIcon } from "@phosphor-icons/react/ssr"

import { Token } from "@/registry/werewolf/ui/token"
import { readChartPalette, readTokenValues } from "@/lib/token-values"
import { LiveTokenValue } from "@/components/live-token-value"
import { getDictionary } from "@/lib/dictionaries"
import { type Lang } from "@/lib/i18n"
import { pageMetadata } from "@/lib/seo"
import {
  HUE_COLUMNS,
  STATUSES,
  STATUS_COLUMNS,
  cellToken,
  groupColorTokens,
  hueRows,
  swatchKind,
  type ColorGroup,
} from "@/lib/color-groups"

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  return pageMetadata({ lang, path: "/docs/foundations/colors", title: `${dict.nav.colors} · ${dict.titles.suffix}` })
}

type Mode = "light" | "dark"
type Values = Record<Mode, Record<string, string>>
const MODES: Mode[] = ["light", "dark"]

// docs/foundations/color.md is the source for this copy ("Use for" column, hue and status sections); edit both together.
const NOTES: Record<ColorGroup, string> = {
  Background:
    "App canvas, cards, popovers and menus, inputs and wells, inverted blocks. Disabled and glass are pending review: disabled controls, translucent panels behind a backdrop blur.",
  Text: "Body and headings, supporting text, hints, disabled labels, text on inverse.",
  Icon: "Icons next to primary or secondary text, icons in disabled controls.",
  Border: "Dividers and outlines, emphasized outlines, form control edges (3:1), glass edges, keyboard focus.",
  Overlay:
    "Hover and pressed states on neutral fills, dimming behind dialogs. The on-solid layers are pending review: hover and pressed on accent, danger, success and warning.",
  Accent: "Primary actions, selected states, links.",
  Hues: "Nine hues, five tokens each: the solid for chart series, status dots and avatars, a soft background and a border for badges, banners and tags, text on the soft background, and text on the solid.",
  Status:
    "Danger, success and warning are aliases of red, green and yellow. They are the only solids that take text and icons, and only with their own on-* tokens.",
}

const slug = (group: string) => group.toLowerCase()
const cellPad = "px-lg py-md"

// A checkerboard from two theme colors, so a translucent fill shows its alpha.
const CHECKER = {
  backgroundImage:
    "repeating-conic-gradient(var(--color-text-tertiary) 0 25%, var(--color-background-page) 0 50%)",
  backgroundSize: "8px 8px",
}

/** One mode's swatch, drawn on the surface the token is used on, with that mode's values via data-theme. */
function Swatch({ token, mode }: { token: string; mode: Mode }) {
  const k = swatchKind(token)
  const base = k.kind === "fill" ? "var(--color-background-page)" : k.kind === "glass" ? undefined : `var(--${k.base})`
  const fg = `var(--${token})`
  return (
    <span
      data-theme={mode}
      title={`${token}, ${mode}`}
      className="inline-flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-inner border border-border-strong"
      style={k.kind === "glass" ? CHECKER : { backgroundColor: base }}
    >
      {k.kind === "text" ? (
        <span className="text-xs leading-none font-medium" style={{ color: fg }}>Aa</span>
      ) : k.kind === "icon" ? (
        <CheckIcon size={12} weight="bold" style={{ color: fg }} aria-hidden />
      ) : k.kind === "layer" ? (
        // Right half only: bare fill on the left, the same fill with the layer on the right.
        <span className="ml-auto h-full w-1/2" style={{ backgroundColor: fg }} />
      ) : (
        <span className="size-full" style={{ backgroundColor: fg }} />
      )}
    </span>
  )
}

function Pair({ token }: { token: string }) {
  return (
    <span className="flex items-center gap-xs">
      {MODES.map((mode) => (
        <Swatch key={mode} token={token} mode={mode} />
      ))}
    </span>
  )
}

function TokenTable({ tokens, values }: { tokens: string[]; values: Values }) {
  return (
    <table className="w-full table-fixed border-collapse text-left text-sm">
      <thead>
        <tr className="border-b border-border text-text-tertiary">
          <th scope="col" className={`w-1/2 font-regular ${cellPad}`}>Token</th>
          <th scope="col" className={`font-regular ${cellPad}`}>Light / Dark</th>
        </tr>
      </thead>
      <tbody>
        {tokens.map((token) => (
          <tr key={token} className="border-b border-border last:border-b-0">
            <td className={`whitespace-nowrap ${cellPad}`}>
              <Token className="font-mono">{token}</Token>
            </td>
            <td className={cellPad}>
              <span className="flex items-center gap-sm">
                <Pair token={token} />
                <span className="font-mono text-xs whitespace-nowrap text-text-secondary">
                  <LiveTokenValue token={token} fallback={values.light[token]} mode="light" /> / <LiveTokenValue token={token} fallback={values.dark[token]} mode="dark" />
                </span>
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Hues and Status: one row per hue, one column per role. The token name is in each cell's tooltip and second line. */
function Matrix({ label, rows, columns, values }: { label: string; rows: string[]; columns: readonly string[]; values: Values }) {
  const cellPad = "px-md py-md"
  return (
    <table className="w-full border-collapse text-left text-sm">
      <thead>
        <tr className="border-b border-border text-text-tertiary">
          <th scope="col" className={`font-regular ${cellPad}`}>{label}</th>
          {columns.map((c) => (
            <th key={c} scope="col" className={`font-regular whitespace-nowrap ${cellPad}`}>
              <code className="font-mono text-xs">{c.replace("<x>", "*")}</code>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((x) => (
          <tr key={x} className="border-b border-border last:border-b-0">
            <th scope="row" className={`font-medium text-text-primary capitalize ${cellPad}`}>{x}</th>
            {columns.map((c) => {
              const token = cellToken(c, x)
              return (
                <td key={c} className={cellPad} data-token={token}>
                  <span className="flex flex-col gap-xs">
                    <Pair token={token} />
                    <span className="font-mono text-xs whitespace-nowrap text-text-tertiary">
                      <LiveTokenValue token={token} fallback={values.light[token]} mode="light" /> / <LiveTokenValue token={token} fallback={values.dark[token]} mode="dark" />
                    </span>
                  </span>
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default function ColorsPage() {
  const values: Values = { light: readTokenValues("light"), dark: readTokenValues("dark") }
  const groups = groupColorTokens(Object.keys(values.dark))
  const hues = hueRows(readChartPalette())
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-3xl px-xl py-2xl">
      <header className="flex flex-col gap-md border-b border-border pb-2xl">
        <h1 className="text-heading-1">Colors</h1>
        <p className="max-w-prose text-body text-text-secondary">
          Each token is named for its job, like <Token swatch="var(--color-background-surface)" className="font-mono">background-surface</Token> or{" "}
          <Token swatch="var(--color-text-secondary)" className="font-mono">text-secondary</Token>. It has one value for light mode and one for
          dark, so a component that uses it follows the theme on its own.
        </p>
        <nav aria-label="Color groups" className="flex flex-wrap gap-sm text-sm">
          {groups.map(({ group }) => (
            <a key={group} href={`#${slug(group)}`} className="rounded-element px-sm py-xs text-text-secondary outline-hidden hover:overlay-hover focus-visible:focus-ring">
              {group}
            </a>
          ))}
        </nav>
      </header>

      {groups.map(({ group, tokens }) => (
        <section key={group} id={slug(group)} aria-labelledby={`${slug(group)}-title`} className="flex scroll-mt-24 flex-col gap-lg">
          <div className="flex flex-col gap-xs">
            <h2 id={`${slug(group)}-title`} className="text-heading-2">{group}</h2>
            <p className="max-w-prose text-sm leading-5 text-text-secondary">{NOTES[group]}</p>
          </div>
          <div className="overflow-x-auto rounded-container border border-border">
            {group === "Hues" ? (
              <Matrix label="Hue" rows={hues} columns={HUE_COLUMNS} values={values} />
            ) : group === "Status" ? (
              <Matrix label="Status" rows={[...STATUSES]} columns={STATUS_COLUMNS} values={values} />
            ) : (
              <TokenTable tokens={tokens} values={values} />
            )}
          </div>
        </section>
      ))}
    </main>
  )
}
