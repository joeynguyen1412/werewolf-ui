import type { Metadata } from "next"
import { IconCheck } from "@tabler/icons-react"

import { Token } from "@/registry/werewolf/ui/token"
import { readChartHues, readTokenValues } from "@/lib/token-values"
import { LiveTokenValue } from "@/components/live-token-value"
import { JsonLd } from "@/components/json-ld"
import { getDictionary } from "@/lib/dictionaries"
import { colorCopy } from "@/lib/dictionaries/foundations"
import { type Lang } from "@/lib/i18n"
import { breadcrumbList, docsBreadcrumbs } from "@/lib/json-ld"
import { pageMetadata } from "@/lib/seo"
import {
  HUE_COLUMNS,
  STATUSES,
  STATUS_COLUMNS,
  cellToken,
  groupColorTokens,
  hueRows,
  swatchKind,
} from "@/lib/color-groups"

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  return pageMetadata({ lang, path: "/docs/foundations/colors", title: `${dict.nav.colors} · ${dict.titles.suffix}`, description: dict.titles.colorsDescription })
}

type Mode = "light" | "dark"
type Values = Record<Mode, Record<string, string>>
const MODES: Mode[] = ["light", "dark"]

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
        <IconCheck size={12} stroke={2.5} style={{ color: fg }} aria-hidden />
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

function TokenTable({ tokens, values, tokenLabel, modesLabel }: { tokens: string[]; values: Values; tokenLabel: string; modesLabel: string }) {
  return (
    <table className="w-full table-fixed border-collapse text-left text-sm">
      <thead>
        <tr className="border-b border-border text-text-tertiary">
          <th scope="col" className={`w-1/2 font-regular ${cellPad}`}>{tokenLabel}</th>
          <th scope="col" className={`font-regular ${cellPad}`}>{modesLabel}</th>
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

export default async function ColorsPage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Lang
  const copy = colorCopy[lang]
  const values: Values = { light: readTokenValues("light"), dark: readTokenValues("dark") }
  const groups = groupColorTokens(Object.keys(values.dark))
  const hues = hueRows(readChartHues())
  const title = getDictionary(lang).nav.colors
  return (
    <>
    <JsonLd data={breadcrumbList(lang, docsBreadcrumbs(lang, "/docs/foundations/colors", title))} />
    <main className="mx-auto flex max-w-5xl flex-col gap-3xl px-xl py-2xl">
      <header className="flex flex-col gap-md border-b border-border pb-2xl">
        <h1 className="font-display text-heading-1">{getDictionary(lang).nav.colors}</h1>
        <p className="max-w-prose text-body text-text-secondary">
          {lang === "vi" ? "Mỗi token đặt tên theo việc nó làm, như" : "Each token is named for its job, like"}{" "}
          <Token swatch="var(--color-background-surface)" className="font-mono">background-surface</Token>{" "}
          {lang === "vi" ? "hay" : "or"}{" "}
          <Token swatch="var(--color-text-secondary)" className="font-mono">text-secondary</Token>.{" "}
          {lang === "vi"
            ? "Mỗi token có một giá trị cho chế độ sáng và một cho chế độ tối, nên component dùng nó sẽ tự theo theme."
            : "It has one value for light mode and one for dark, so a component that uses it follows the theme on its own."}
        </p>
        <nav aria-label={copy.groupsLabel} className="flex flex-wrap gap-sm text-sm">
          {groups.map(({ group }) => (
            <a
              key={group}
              href={`#${slug(group)}`}
              className="relative inline-flex items-center rounded-element px-sm py-xs text-text-secondary outline-hidden transition-control duration-fast ease-standard before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2 hover:overlay-hover focus-visible:focus-ring"
            >
              {copy.groups[group]}
            </a>
          ))}
        </nav>
      </header>

      {groups.map(({ group, tokens }) => (
        <section key={group} id={slug(group)} aria-labelledby={`${slug(group)}-title`} className="flex scroll-mt-[calc(var(--site-header-height,8rem)+var(--size-element-lg)+var(--spacing-lg))] flex-col gap-lg md:scroll-mt-[calc(var(--site-header-height,8rem)+var(--spacing-lg))]">
          <div className="flex flex-col gap-xs">
            <h2 id={`${slug(group)}-title`} className="text-heading-2">{copy.groups[group]}</h2>
            <p className="max-w-prose text-sm leading-5 text-text-secondary">{copy.notes[group]}</p>
          </div>
          <div className="overflow-x-auto rounded-container border border-border">
            {group === "Hues" ? (
              <Matrix label={copy.hue} rows={hues} columns={HUE_COLUMNS} values={values} />
            ) : group === "Status" ? (
              <Matrix label={copy.status} rows={[...STATUSES]} columns={STATUS_COLUMNS} values={values} />
            ) : (
              <TokenTable tokens={tokens} values={values} tokenLabel={copy.token} modesLabel={copy.modes} />
            )}
          </div>
        </section>
      ))}
    </main>
    </>
  )
}
