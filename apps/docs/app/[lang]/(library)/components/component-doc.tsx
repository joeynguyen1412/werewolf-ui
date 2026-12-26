"use client"

import * as React from "react"
import { IconCircleCheck, IconCircleX } from "@tabler/icons-react"

import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Input } from "@/registry/werewolf/ui/input"
import { Logo } from "@/registry/werewolf/ui/logo"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/werewolf/ui/select"
import { Switch } from "@/registry/werewolf/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import { cn } from "@/registry/werewolf/lib/utils"
import type { ComponentSpec } from "@/lib/spec"
import { sectionsFor, type SectionId } from "@/lib/doc-sections"
import { exampleId, variantId } from "@/lib/heading-ids"
import { usage } from "@/lib/usage"
import { localizeCode, localizeData, localizeValues, sampleText } from "@/lib/dictionaries/samples"
import { responsiveExamples } from "@/lib/responsive-examples"
import { parseJsx, renderJsx, type JsxNode } from "@/lib/jsx-lite"
import { angularCode } from "@/lib/angular-code"
import { svelteCode } from "@/lib/svelte-code"
import { vueCode } from "@/lib/vue-code"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { useExampleValues } from "@/lib/example-state"
import { belongsToOtherType, chartPropGroups } from "@/lib/chart-docs"
import {
  controlsFor,
  defaultValues,
  inactiveControls,
  isCompactEnum,
  optionLabel,
  previewCode,
  previewTree,
  variantTrees,
  visualEnums,
  type Control,
  type Values,
} from "@/lib/previews"
import { CodeBlock as SharedCodeBlock, CopyButton as SharedCopyButton } from "@/components/code-block"
import { Inline } from "@/components/doc-view"
import { FitStage } from "@/components/fit-stage"
import { format, getDictionary } from "@/lib/dictionaries"
import { installCommand } from "@/lib/docs/release"
import { previewLabels } from "@/lib/dictionaries/preview-labels"
import { localePath, type Lang } from "@/lib/i18n"
import { IntentLink } from "@/components/intent-link"
import { SCENARIO_COVERAGE } from "@/lib/interaction-scenarios"
import {
  defaultNativeCode,
  deferredComponentNote,
  nativeCoverage,
  nativeExampleFor,
  nativeInitCommand,
  nativeInstallCommand,
  nativePlatforms,
  platformDifferences,
  propNotes,
  sizeCaption,
  supportRows,
  type DocsPlatform,
  type NativePlatform,
  type SupportCell,
} from "@/lib/native-page"
import {
  frameworkById,
  frameworksFor,
  frameworksIn,
  setFramework,
  useFramework,
  type FrameworkCode,
  type FrameworkId,
} from "@/lib/frameworks"
import { OnThisPage } from "@/components/on-this-page"

// Headings clear the sticky bar (settings from md, the menu bar below md) when reached through an anchor link.
const anchorClassName = "scroll-mt-[calc(var(--site-header-height,8rem)+var(--size-element-lg)+var(--spacing-lg))] md:scroll-mt-[calc(var(--site-header-height,8rem)+var(--spacing-lg))]"

const DocText = React.createContext(getDictionary("en").componentDoc)
const useText = () => React.useContext(DocText)
const DocLang = React.createContext<Lang>("en")
/** The platform of the framework the reader picked in a Code tab: install, accessibility and support follow it. */
const DocPlatform = React.createContext<DocsPlatform>("web")
/** The frameworks this page offers and the one shown; a picked framework the page lacks falls back to React. */
const DocFramework = React.createContext<{ available: FrameworkId[]; shown: FrameworkId }>({ available: ["react"], shown: "react" })
/** The chart type shown on the page. The preview and the props table follow it, so one switch drives both. */
const DocChart = React.createContext<{ type: string; setType: (type: string) => void }>({ type: "line", setType: () => {} })
const DocUsage = React.createContext<{ when: string[]; whenNot: string[] } | null>(null)
/** The label for a coded value in the page language: the translation, else PREVIEW_LABELS, then sample copy. */
function usePreviewLabel() {
  const lang = React.useContext(DocLang)
  const labels = previewLabels[lang]
  return (component: string, prop: string, value: string) => {
    const label = labels[component]?.[prop]?.[value] ?? optionLabel(component, prop, value)
    return label ? sampleText(label, lang) : label
  }
}

export function ComponentDoc({
  spec,
  lang = "en",
  usage: usageText,
}: {
  spec: ComponentSpec
  lang?: Lang
  usage?: { when: string[]; whenNot: string[] }
}) {
  const dict = getDictionary(lang)
  const sections = sectionsFor(spec, dict.componentDoc.sections)
  const shown = new Set(sections.map((s) => s.id))
  const pageUsage = usageText ?? usage[spec.name] ?? { when: [], whenNot: [] }
  const picked = useFramework()
  const available = React.useMemo(() => frameworksFor(spec), [spec])
  const shownFramework = available.includes(picked) ? picked : "react"
  const frameworkValue = React.useMemo(() => ({ available, shown: shownFramework }), [available, shownFramework])
  const platform = frameworkById(shownFramework).platform
  const [chartType, setChartType] = React.useState("line")
  const chartValue = React.useMemo(() => ({ type: chartType, setType: setChartType }), [chartType])
  const t = dict.componentDoc
  return (
    <DocLang.Provider value={lang}>
    <DocPlatform.Provider value={platform}>
    <DocFramework.Provider value={frameworkValue}>
    <DocUsage.Provider value={pageUsage}>
    <DocChart.Provider value={chartValue}>
    <DocText.Provider value={t}>
      <div data-slot="component-doc" className="flex gap-2xl">
        <main className="flex min-w-0 flex-1 flex-col gap-3xl">
          {/* The name large, what it is below it, both at the full content width. */}
          <header className="flex flex-col gap-md">
            <h1 className="min-w-0 font-display text-display-1 text-balance break-words">
              {/* A long name breaks before a capital, never in the middle of a word. */}
              {spec.title.split(/(?<=[a-z])(?=[A-Z])/).map((word, index) => (
                <React.Fragment key={index}>
                  {index > 0 ? <wbr /> : null}
                  {word}
                </React.Fragment>
              ))}
            </h1>
            <p className="text-body text-text-secondary">{spec.description}</p>
            <TestedLine component={spec.title} framework={shownFramework} />
          </header>

          {shown.has("preview") && <PreviewSection spec={spec} />}
          {shown.has("usage") && <UsageSection />}
          {shown.has("support") && <SupportSection spec={spec} />}
          {shown.has("variants") && <VariantsSection spec={spec} />}
          {shown.has("examples") && <ExamplesSection spec={spec} />}
          {shown.has("guidelines") && <GuidelinesSection spec={spec} />}
          {shown.has("props") && <PropsSection spec={spec} />}
          {shown.has("anatomy") && <AnatomySection spec={spec} />}
          {shown.has("a11y") && <A11ySection spec={spec} />}
          {shown.has("install") && <InstallSection name={spec.name} />}
        </main>
        <OnThisPage sections={sections} label={dict.nav.onThisPage} />
      </div>
    </DocText.Provider>
    </DocChart.Provider>
    </DocUsage.Provider>
    </DocFramework.Provider>
    </DocPlatform.Provider>
    </DocLang.Provider>
  )
}

/**
 * One fact under the description, only for a component the shared interaction scenarios test, with the count of the
 * framework on show. Nothing tests SwiftUI or Compose this way, so they get no line.
 */
function TestedLine({ component, framework }: { component: string; framework: FrameworkId }) {
  const t = useText()
  const lang = React.useContext(DocLang)
  const row = SCENARIO_COVERAGE.find((entry) => entry.component === component)
  if (!row || frameworkById(framework).platform !== "web") return null
  const angular = framework === "angular"
  return (
    <p data-slot="tested" className="text-sm text-text-secondary">
      <IntentLink
        href={localePath(lang, "/docs/interaction-testing")}
        className="rounded-element underline underline-offset-2 hover:text-text-primary focus-visible:focus-ring"
      >
        {format(angular ? t.tested.angular : t.tested.web, { n: angular ? row.angular : row.web })}
      </IntentLink>
    </p>
  )
}

function Section({ id, className, children }: { id: SectionId; className?: string; children: React.ReactNode }) {
  const t = useText()
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-lg", className)}>
      <h2 data-doc-heading id={id} className={cn(anchorClassName, "text-heading-3")}>
        {t.sections[id]}
      </h2>
      {children}
    </section>
  )
}

function ListBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="flex flex-col gap-sm">
      <h3 className="text-sm font-medium text-text-primary">{title}</h3>
      <ul className="flex list-disc flex-col gap-sm pl-lg text-sm text-text-secondary">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

function UsageSection() {
  const t = useText()
  const { when, whenNot } = React.useContext(DocUsage) ?? { when: [], whenNot: [] }
  return (
    <Section id="usage">
      <div className="grid gap-xl md:grid-cols-2">
        <ListBlock title={t.whenToUse} items={when} />
        <ListBlock title={t.whenNotToUse} items={whenNot} />
      </div>
    </Section>
  )
}

function VariantsSection({ spec }: { spec: ComponentSpec }) {
  return (
    <Section id="variants" className="gap-2xl">
      {visualEnums(spec).map(([prop, p]) => (
        <VariantGroup
          key={prop}
          spec={spec}
          prop={prop}
          description={p.description}
          defaultValue={String(p.default ?? "")}
        />
      ))}
    </Section>
  )
}

function VariantGroup({
  spec,
  prop,
  description,
  defaultValue,
}: {
  spec: ComponentSpec
  prop: string
  description: string
  defaultValue: string
}) {
  const t = useText()
  const previewLabel = usePreviewLabel()
  const lang = React.useContext(DocLang)
  const { available } = React.useContext(DocFramework)
  const variants = React.useMemo(() => variantTrees(spec, prop, lang), [spec, prop, lang])
  const all = variants.flatMap((v) => v.tree)
  const code = cellCode(all, lang, () => undefined, available)
  const id = variantId(prop)
  return (
    <section aria-labelledby={id} className="flex flex-col gap-md">
      <div className="flex flex-col gap-xs">
        <h3 data-doc-heading id={id} className={cn(anchorClassName, "font-mono text-sm font-medium text-text-primary")}>
          {prop}
        </h3>
        <p className="text-sm text-text-secondary">{description}</p>
      </div>
      {/* All values of the prop in one cell, so they compare side by side. */}
      <DemoCell code={code} labelledBy={id}>
        {/* Each value takes its own width (at least 7rem, so short ones line up in columns) and the row wraps only
            when the next one does not fit: a size set stays on one row, a wide preview moves down whole instead
            of being cut. Items in a row stretch to the tallest, so previews center on one line and labels share
            the line below them. gap-x-2xl keeps two wide previews (two lists, two fields) from reading as one. */}
        <ul className={spec.name === "chart" ? "grid gap-xl p-md md:p-xl" : "flex flex-wrap justify-center gap-x-2xl gap-y-xl p-md md:p-xl"}>
          {variants.map(({ value, tree }) => (
            <li key={value} className={spec.name === "chart" ? "flex w-full min-w-0 flex-col gap-md" : "flex max-w-full min-w-28 flex-col items-center gap-md"}>
              {/* Wide examples wrap within the cell; visible overflow keeps focus rings and hit areas usable. */}
              <div className={cn("flex min-w-0 max-w-full flex-1 items-center justify-center", spec.name === "chart" && "w-full")}>
                {/* open is true, so something shown by state (a toast) shows in every cell; dialogs open only on a control. */}
                {renderJsx(tree, {
                  components: scopeComponents,
                  values: { ...localizeData(exampleHandlers, lang), open: true, setOpen: () => {} },
                })}
              </div>
              <p className="flex items-center gap-sm text-sm">
                <span className="font-mono text-text-primary">{value}</span>
                {previewLabel(spec.name, prop, value) && <span className="text-text-secondary">{previewLabel(spec.name, prop, value)}</span>}
                {value === defaultValue && <span className="text-text-tertiary">{t.defaultMark}</span>}
              </p>
            </li>
          ))}
        </ul>
      </DemoCell>
    </section>
  )
}

// Keep inactive panels mounted for state retention, but out of layout so code never reserves preview height.
const demoPanelClassName = "col-start-1 row-start-1 flex flex-col data-[state=inactive]:absolute data-[state=inactive]:inset-0 data-[state=inactive]:invisible [&>*]:flex-1"

/**
 * A demo and its code as the two tabs of one cell. The Preview tab always renders React. The Code tab shows the code of
 * the framework picked on the page, under a row of tabs for every framework the cell has code for (Joey, 2026-12-19:
 * underline tabs below the segmented Preview and Code switch); picking one switches every cell and is kept for the next
 * page. Copy sits on the tab row, outside the panels, so it shows on both tabs and copies
 * the code on show. The tab list is named by the heading above the cell.
 */
function DemoCell({
  code,
  footers,
  labelledBy,
  children,
}: {
  code: FrameworkCode
  /** Under the code of one framework: what it is written in and how it differs from the web. */
  footers?: Partial<Record<FrameworkId, React.ReactNode>>
  labelledBy: string
  children: React.ReactNode
}) {
  const t = useText()
  const { shown: picked } = React.useContext(DocFramework)
  const listed = frameworksIn(code)
  const shown = listed.includes(picked) ? picked : "react"
  const framework = frameworkById(shown)
  const missing = picked !== shown ? frameworkById(picked) : null
  const shownCode = code[shown] ?? code.react
  return (
    <Tabs defaultValue="preview" className="gap-0 overflow-hidden rounded-container border border-border bg-background-page">
      <div className="flex flex-wrap items-center justify-between gap-md border-b border-border px-md py-sm">
        <TabsList variant="segmented" size="sm" aria-labelledby={labelledBy}>
          <TabsTrigger value="preview">{t.previewTab}</TabsTrigger>
          <TabsTrigger value="code">{t.codeTab}</TabsTrigger>
        </TabsList>
        <CopyButton code={shownCode} />
      </div>
      {/* Only the active panel sizes the cell. The other stays mounted and invisible, outside layout,
          so it retains state without reserving space or accepting focus. */}
      <div className="relative grid grid-cols-[minmax(0,1fr)]">
        <TabsContent
          value="preview"
          forceMount
          className={demoPanelClassName}
        >
          {children}
        </TabsContent>
        <TabsContent value="code" forceMount className={demoPanelClassName}>
          <div className="flex flex-col" data-slot="framework-code" data-framework={shown}>
            <FrameworkSwitch listed={listed} shown={shown} />
            {missing && (
              <p data-slot="framework-fallback" className="border-b border-border p-md text-xs text-text-secondary">
                {format(t.frameworkFallback, { framework: missing.name, shown: framework.name })}
              </p>
            )}
            <SharedCodeBlock code={shownCode} lang={framework.codeLang} labels={{ copy: t.copy, copied: t.copied }} copyVisible={false} className="flex-1 rounded-none border-0" />
            {footers?.[shown]}
          </div>
        </TabsContent>
      </div>
    </Tabs>
  )
}

/**
 * The framework tabs at the top of a Code tab. Their baseline runs edge to edge of the cell while the tabs keep its
 * padding. With one framework it is a label on the same row, so the reader still sees what the code is.
 */
function FrameworkSwitch({ listed, shown }: { listed: FrameworkId[]; shown: FrameworkId }) {
  const t = useText()
  if (listed.length < 2) {
    return (
      <span data-slot="framework-name" className="flex items-center gap-xs border-b border-border px-md py-sm text-sm text-text-secondary">
        <Logo name={frameworkById(shown).logo} size="sm" />
        {frameworkById(shown).name}
      </span>
    )
  }
  return (
    // The top gap sits on the root, not the list: the list has a fixed height, so padding on it would shrink the tabs.
    <Tabs value={shown} onValueChange={(value) => setFramework(value as FrameworkId)} className="pt-sm">
      <TabsList size="sm" aria-label={t.framework} data-slot="framework-switch" className="overflow-x-auto overflow-y-hidden px-md">
        {listed.map((id) => (
          <TabsTrigger key={id} value={id}>
            <Logo name={frameworkById(id).logo} size="sm" />
            {frameworkById(id).name}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

/**
 * Under native code: the language and the status. Under the page's main preview (`detail`) also the size at the
 * preview's values, how much of the web API the platform covers, and what differs.
 */
function NativeCodeFooter({ spec, platform, size, detail = false }: { spec: ComponentSpec; platform: NativePlatform; size?: unknown; detail?: boolean }) {
  const t = useText()
  const framework = frameworkById(platform === "ios" ? "swiftui" : "compose")
  const status = spec.native?.status?.[platform]
  const caption = detail ? sizeCaption(spec, platform, size) : null
  const coverage = nativeCoverage(spec)
  return (
    <div data-slot="native-code-footer" className="flex flex-col gap-md border-t border-border p-md">
      <p className="text-xs text-text-secondary">
        <span className="font-mono text-text-primary">{framework.language}</span> · {t.nativeCodeNote}
        {status && (
          <>
            {" "}
            <span data-slot="platform-status" className="text-text-tertiary">{t.nativeStatus[status]}</span>
          </>
        )}
      </p>
      {caption && (
        <p data-slot="native-size" className="font-mono text-xs text-text-secondary">
          {format(t.sizeCaption, { size: caption.size, height: caption.height, target: caption.target, unit: caption.unit })}
        </p>
      )}
      {detail && (
      <p data-slot="platform-coverage" className="text-xs text-text-secondary">
        {format(coverage.variants === undefined ? t.coverageProps : t.coverage, {
          props: coverage.props,
          webProps: coverage.webProps,
          variants: coverage.variants ?? 0,
          allVariants: coverage.allVariants ?? 0,
        })}{" "}
        <a href="#support" className="rounded-element text-text-primary underline underline-offset-2 focus-visible:focus-ring">
          {t.coverageLink}
        </a>
      </p>
      )}
      {detail && <Differences spec={spec} platform={platform} />}
    </div>
  )
}

/** A footer for each native framework in `code`: the full one under the main preview, the short one under an example. */
function nativeFooters(spec: ComponentSpec, code: FrameworkCode, options: { size?: unknown; detail?: boolean } = {}): Partial<Record<FrameworkId, React.ReactNode>> {
  return Object.fromEntries(
    frameworksIn(code)
      .filter((id) => frameworkById(id).platform !== "web")
      .map((id) => [id, <NativeCodeFooter key={id} spec={spec} platform={frameworkById(id).platform as NativePlatform} {...options} />]),
  )
}

const PRINTERS: Partial<Record<FrameworkId, (tree: JsxNode[], lang: Lang) => string | undefined>> = { vue: vueCode, svelte: svelteCode, angular: angularCode }

/**
 * The code of one cell per framework: each web framework printed from the rendered tree, native from the spec when it has
 * some.
 */
function cellCode(tree: JsxNode[], lang: Lang, native: (platform: NativePlatform) => string | undefined, available: FrameworkId[]): FrameworkCode {
  const code: FrameworkCode = { react: previewCode(tree, lang) }
  for (const id of available) {
    if (id === "react") continue
    const value = PRINTERS[id] ? PRINTERS[id](tree, lang) : native(frameworkById(id).platform as NativePlatform)
    if (value) code[id] = value
  }
  return code
}

function PreviewSection({ spec }: { spec: ComponentSpec }) {
  const t = useText()
  const lang = React.useContext(DocLang)
  const { available } = React.useContext(DocFramework)
  const controls = React.useMemo(() => controlsFor(spec), [spec])
  const defaults = React.useMemo(() => localizeValues(defaultValues(controls), controls, lang), [controls, lang])
  const [values, setValues] = React.useState<Values>(defaults)
  const chart = spec.name === "chart"
  const chartContext = React.useContext(DocChart)
  // The page-level chart type and this panel's `type` value are one thing; whichever side changes carries the other.
  React.useEffect(() => {
    if (chart) chartContext.setType(String(values.type))
  }, [chart, values.type]) // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (chart) setValues((current) => (current.type === chartContext.type ? current : { ...current, type: chartContext.type }))
  }, [chart, chartContext.type])
  const inactive = inactiveControls(spec.name, values)
  const tree = previewTree(spec, values, lang)
  const code = cellCode(tree, lang, (platform) => defaultNativeCode(spec, platform), available)
  const example = useExampleValues(true, lang)
  // Something shown by state (a toast that closed on its own) shows again when a control changes.
  React.useEffect(() => {
    example.values.setOpen(true)
    example.setAlertVisible(true)
  }, [values, example.values.setOpen, example.setAlertVisible])

  const reset = () => setValues(defaults)
  // Chart: essentials and the selected type's own props stay in view; everything else sits in a collapsed group.
  const chartGroups = chart ? chartPropGroups(String(values.type)) : null
  const shownControls = chartGroups
    ? controls.filter((c) => (chartGroups.essential.includes(c.name) || chartGroups.specific.includes(c.name)))
    : controls
  const advancedControls = chartGroups
    ? controls.filter((c) => !chartGroups.essential.includes(c.name) && !chartGroups.specific.includes(c.name) && !belongsToOtherType(c.name, String(values.type)))
    : []
  const widePreview = spec.name === "sidebar" || spec.name === "bottom-nav" || spec.name === "chart"

  // The props panel is part of the Preview tab, so the Code tab gets the full width of the cell. Values live here,
  // so they survive a switch to Code and back.
  return (
    <Section id="preview">
      <DemoCell code={code} footers={nativeFooters(spec, code, { size: values.size, detail: true })} labelledBy="preview">
        {/* A component with nothing to change in its preview (Breadcrumb) gets no panel, and the demo the full width. */}
        <div className={cn("grid grid-cols-[minmax(0,1fr)]", controls.length > 0 && !widePreview && "lg:grid-cols-[minmax(0,1fr)_360px]")}>
          <div key={JSON.stringify(values)} className="flex flex-col items-center justify-center gap-md p-md md:p-xl">
            {(spec.name !== "alert" || example.alertVisible) &&
              // The 393px bottom-nav canvas scales to the cell instead of scrolling on a phone.
              (spec.name === "bottom-nav" ? (
                <FitStage className="w-full">{renderJsx(tree, { components: scopeComponents, values: example.values })}</FitStage>
              ) : (
                renderJsx(tree, { components: scopeComponents, values: example.values })
              ))}
            {spec.name === "command" && example.selectedCommand && <p role="status" className="text-sm text-text-secondary">{t.selected}: {example.selectedCommand}</p>}
          </div>
          {controls.length > 0 && (
            <ControlsPanel
              component={spec.name}
              controls={shownControls}
              advanced={advancedControls}
              values={values}
              inactive={inactive}
              onChange={setValues}
              onReset={reset}
              className={cn("border-t border-border", widePreview ? "[&>ul]:grid [&>ul]:gap-lg md:[&>ul]:grid-cols-2" : "lg:border-t-0 lg:border-l")}
            />
          )}
        </div>
      </DemoCell>
    </Section>
  )
}

function ControlsPanel({
  component,
  controls,
  advanced = [],
  values,
  inactive,
  onChange,
  onReset,
  className,
  footer,
}: {
  component: string
  controls: Control[]
  /** Props most readers never touch, in a group that starts closed. */
  advanced?: Control[]
  values: Values
  inactive: Set<string>
  onChange: (v: Values) => void
  onReset: () => void
  className?: string
  footer?: React.ReactNode
}) {
  const t = useText()
  const row = (c: Control) => {
    const current = values[c.name]
    const dirty = current !== c.default
    const disabled = inactive.has(c.name)
    return (
      <li key={c.name} className="flex min-w-0 flex-wrap items-center justify-between gap-x-md gap-y-xs">
        <span className="flex min-w-0 items-center gap-sm text-sm text-text-secondary">
          {dirty && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-accent" />}
          <span className="truncate font-sans">{c.name}</span>
        </span>
        <ControlInput
          component={component}
          control={c}
          value={current}
          disabled={disabled}
          onChange={(v) => onChange({ ...values, [c.name]: v })}
        />
      </li>
    )
  }
  return (
    <div className={cn("flex flex-col gap-md p-md", className)}>
      <div className="flex items-center justify-between gap-sm">
        <p className="text-sm font-medium text-text-primary">{t.propsPanel}</p>
        <Button type="button" variant="secondary" size="md" onClick={onReset}>
          {t.reset}
        </Button>
      </div>
      <ul className="flex flex-col gap-md">{controls.map(row)}</ul>
      {advanced.length > 0 && (
        <details data-slot="advanced-controls" className="group border-t border-border pt-md">
          <summary className="cursor-pointer text-sm font-medium text-text-primary">{t.advanced}</summary>
          <ul className="mt-md flex flex-col gap-md">{advanced.map(row)}</ul>
        </details>
      )}
      {footer}
    </div>
  )
}

function ControlInput({
  component,
  control,
  value,
  disabled,
  onChange,
}: {
  component: string
  control: Control
  value: string | boolean
  disabled: boolean
  onChange: (v: string | boolean) => void
}) {
  const previewLabel = usePreviewLabel()
  // md, like the Select and Input next to it. sm keeps its 28 by 16 look on touch, too small to read or hit on a phone;
  // md follows the input and grows to 36 by 20 there.
  if (control.kind === "switch") {
    return (
      <Switch
        size="md"
        aria-label={control.name}
        disabled={disabled}
        checked={value === true}
        onCheckedChange={onChange}
      />
    )
  }

  if (control.kind === "select" && isCompactEnum(control)) {
    const label = (option: string) =>
      control.labels?.[option] === undefined ? undefined : previewLabel(component, control.name, option)
    return (
      <Tabs value={String(value)} onValueChange={onChange} className="max-w-full">
        <TabsList variant="segmented" size="sm" aria-label={control.name} data-slot="control-segmented" className="max-w-full overflow-x-auto overflow-y-hidden">
          {control.options.map((option) => (
            <TabsTrigger key={option} value={option} disabled={disabled}>
              {label(option) ?? option}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    )
  }

  if (control.kind === "select") {
    // A value with a human label (Monday, 8 px) shows that label. Raw prop values use the same UI font.
    // The code under the preview keeps the prop value.
    const label = (option: string) =>
      control.labels?.[option] === undefined ? undefined : previewLabel(component, control.name, option)
    return (
      <Select value={String(value)} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger size="md" aria-label={control.name} className="max-w-[160px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {control.options.map((option) => (
            <SelectItem key={option} value={option}>
              {label(option) ?? option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }

  return (
    <Input
      size="md"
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
        <ExampleCard
          key={example.anchor ?? example.title}
          title={example.title}
          anchor={example.anchor}
          description={example.description}
          code={example.code}
          spec={spec}
        />
      ))}
    </Section>
  )
}

function ExampleCard({ title, anchor, description, code, spec }: { title: string; anchor?: string; description?: string; code: string; spec: ComponentSpec }) {
  const t = useText()
  const { available } = React.useContext(DocFramework)
  const lang = React.useContext(DocLang)
  const source = React.useMemo(() => localizeCode(code, lang), [code, lang])
  const tree = React.useMemo(() => responsiveExamples(parseJsx(source)), [source])
  // Only the bottom-nav canvas is wider than a phone cell; it scales as a whole instead of scrolling.
  const fits = React.useMemo(() => tree.some((n) => n.type === "element" && n.props["data-slot"] === "bottom-nav-preview"), [tree])
  const example = useExampleValues(true, lang)
  const id = exampleId(anchor ?? title)
  const cells = cellCode(tree, lang, (platform) => nativeExampleFor(spec, title, platform), available)
  return (
    <div className="flex flex-col gap-md">
      <div className="flex flex-col gap-xs">
        <h3 data-doc-heading id={id} className={cn(anchorClassName, "text-sm font-medium text-text-primary")}>
          {title}
        </h3>
        {description && <p className="text-sm text-text-secondary">{description}</p>}
      </div>
      <DemoCell code={cells} footers={nativeFooters(spec, cells)} labelledBy={id}>
        <div className="flex flex-wrap items-center justify-center gap-md p-md md:p-xl">
          {/* Shown by state, an example (a toast) stays open, so it can be read next to its code. */}
          {(fits ? (
            <FitStage className="w-full">
              {renderJsx(example.alertVisible ? tree : tree.filter((node) => node.type !== "element" || node.name !== "Alert"), {
                components: scopeComponents,
                values: { ...example.values, open: true, setOpen: () => {} },
              })}
            </FitStage>
          ) : (
            renderJsx(example.alertVisible ? tree : tree.filter((node) => node.type !== "element" || node.name !== "Alert"), {
              components: scopeComponents,
              values: { ...example.values, open: true, setOpen: () => {} },
            })
          ))}
          {example.selectedCommand && <p role="status" className="text-sm text-text-secondary">{t.selected}: {example.selectedCommand}</p>}
        </div>
      </DemoCell>
    </div>
  )
}

function AnatomySection({ spec }: { spec: ComponentSpec }) {
  const t = useText()
  const parts = Object.entries(spec.anatomy)
  return (
    <Section id="anatomy">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border-strong font-mono text-xs text-text-tertiary">
              <th scope="col" className="py-sm pr-lg font-regular">
                {t.part}
              </th>
              <th scope="col" className="py-sm font-regular">
                {t.description}
              </th>
            </tr>
          </thead>
          <tbody>
            {parts.map(([part, description]) => (
              <tr key={part} className="border-b border-border">
                <td className="py-sm pr-lg font-mono text-text-primary">{part}</td>
                <td className="min-w-56 py-sm text-text-secondary">{description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  )
}

type PropRow = [string, ComponentSpec["props"][string]]

function PropsTable({ spec, rows }: { spec: ComponentSpec; rows: PropRow[] }) {
  const t = useText()
  const lang = React.useContext(DocLang)
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border-strong font-mono text-xs text-text-tertiary">
            {[t.name, t.type, t.values, t.defaultColumn, t.description].map((h) => (
              <th key={h} scope="col" className="py-sm pr-lg font-regular">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, prop]) => (
            <tr key={name} data-prop={name} className="border-b border-border align-top">
              <td className="py-sm pr-lg font-mono text-text-primary">
                {name}
                {prop.required && <span className="text-text-tertiary"> {t.requiredMark}</span>}
              </td>
              <td className="py-sm pr-lg font-mono text-xs text-text-secondary">{prop.tsType ?? prop.type}</td>
              <td className="py-sm pr-lg font-mono text-xs text-text-secondary">
                {prop.values?.join(" | ") ?? "-"}
              </td>
              <td className="py-sm pr-lg font-mono text-xs text-text-secondary">
                {prop.default === undefined ? "-" : String(prop.default)}
              </td>
              <td className="min-w-56 py-sm text-text-secondary">
                {prop.description}
                {propNotes(spec, name, prop, lang).map((note) => (
                  <span key={note} className="text-text-tertiary">
                    {" "}
                    {note}
                  </span>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Chart props in three groups: the essentials, the props of the selected type, and a collapsed Advanced group. */
function ChartPropsTables({ spec }: { spec: ComponentSpec }) {
  const t = useText()
  const { type } = React.useContext(DocChart)
  const groups = chartPropGroups(type)
  const pick = (names: string[]): PropRow[] => names.flatMap((name) => (spec.props[name] ? [[name, spec.props[name]] as PropRow] : []))
  const specific = pick(groups.specific)
  return (
    <div className="flex flex-col gap-lg">
      <p className="text-sm text-text-secondary">{t.typeHint}</p>
      <PropsTable spec={spec} rows={pick(groups.essential)} />
      {specific.length > 0 && (
        <div className="flex flex-col gap-sm">
          <h3 className="text-sm font-medium text-text-primary">{format(t.typeProps, { type })}</h3>
          <PropsTable spec={spec} rows={specific} />
        </div>
      )}
      <details data-slot="advanced-props" className="flex flex-col gap-sm">
        <summary className="cursor-pointer text-sm font-medium text-text-primary">{t.advanced}</summary>
        <div className="mt-sm">
          <PropsTable spec={spec} rows={pick(groups.advanced)} />
        </div>
      </details>
    </div>
  )
}

function PropsSection({ spec }: { spec: ComponentSpec }) {
  const t = useText()
  const lang = React.useContext(DocLang)
  const rows = Object.entries(spec.props)
  const slots = Object.entries(spec.slots ?? {})
  const componentNote = deferredComponentNote(spec, lang)
  return (
    <Section id="props">
      {spec.name === "chart" ? <ChartPropsTables spec={spec} /> : rows.length > 0 && <PropsTable spec={spec} rows={rows} />}
      {componentNote && <p className="text-sm text-text-secondary">{componentNote}</p>}
      {slots.length > 0 && (
        <div className="flex flex-col gap-sm">
          <h3 className="text-sm font-medium text-text-primary">{t.slots}</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-strong font-mono text-xs text-text-tertiary">
                  {[t.name, t.requiredColumn, t.description].map((h) => (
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
                    <td className="py-sm pr-lg font-mono text-xs text-text-secondary">
                      {slot.required ? t.yes : t.no}
                    </td>
                    <td className="min-w-56 py-sm text-text-secondary">{slot.description}</td>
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
  const t = useText()
  const platform = React.useContext(DocPlatform)
  const { role, keyboard, notes } = spec.a11y
  return (
    <Section id="a11y">
      <p className="text-sm text-text-secondary">
        {t.role}: <code className="font-mono text-text-primary">{role}</code>
      </p>
      {platform !== "web" && <NativeA11y spec={spec} platform={platform} />}
      {keyboard.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border-strong font-mono text-xs text-text-tertiary">
                <th scope="col" className="py-sm pr-lg font-regular">
                  {t.keys}
                </th>
                <th scope="col" className="py-sm font-regular">
                  {t.action}
                </th>
              </tr>
            </thead>
            <tbody>
              {keyboard.map((row) => (
                <tr key={row.keys} className="border-b border-border">
                  <td className="py-sm pr-lg font-mono text-text-primary">{row.keys}</td>
                  <td className="min-w-56 py-sm text-text-secondary">{row.action}</td>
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
  const t = useText()
  if (!items.length) return null
  const Icon = kind === "do" ? IconCircleCheck : IconCircleX
  return (
    <div
      data-kind={kind}
      className={cn("flex flex-col gap-md rounded-container p-lg", kind === "do" ? "bg-background-success" : "bg-background-danger")}
    >
      <h3 className={cn("flex items-center gap-sm text-sm font-medium", kind === "do" ? "text-text-success" : "text-text-danger")}>
        <Icon size={16} aria-hidden />
        {kind === "do" ? t.do : t.dont}
      </h3>
      <ul className="flex list-disc flex-col gap-sm pl-lg text-sm text-text-primary">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

function InstallSection({ name }: { name: string }) {
  const t = useText()
  const lang = React.useContext(DocLang)
  const platform = React.useContext(DocPlatform)
  const { shown } = React.useContext(DocFramework)
  const note = platform === "web" ? t.installNote : format(t.installNoteNative, { platform })
  return (
    <Section id="install" className="gap-sm">
      {platform === "web" ? (
        <CodeBlock code={installCommand(name, shown === "swiftui" || shown === "compose" ? "react" : shown)} />
      ) : (
        <ol className="flex flex-col gap-md">
          {[
            { title: t.installStepInit, code: nativeInitCommand(platform) },
            { title: t.installStepAdd, code: nativeInstallCommand(name, platform) },
          ].map((step, index) => (
            <li key={step.code} className="flex flex-col gap-sm">
              <p className="text-sm font-medium text-text-primary">
                {index + 1}. {step.title}
              </p>
              <CodeBlock code={step.code} />
            </li>
          ))}
        </ol>
      )}
      <p className="text-sm text-text-secondary">
        <Inline
          text={note}
          lang={lang}
          tokenNames={new Set()}
        />
      </p>
    </Section>
  )
}

function CodeBlock({ code }: { code: string }) {
  const t = useText()
  return <SharedCodeBlock code={code} lang="bash" labels={{ copy: t.copy, copied: t.copied }} />
}

function CopyButton({ code, className }: { code: string; className?: string }) {
  const t = useText()
  return <SharedCopyButton code={code} labels={{ copy: t.copy, copied: t.copied }} className={className} />
}

/** Props that exist on one side only, and what is deferred. Each group names itself in words, so color never carries it. */
function Differences({ spec, platform }: { spec: ComponentSpec; platform: NativePlatform }) {
  const t = useText()
  const diff = platformDifferences(spec, platform)
  const groups = [
    { key: "native", word: t.wordNativeOnly, items: diff.nativeOnly, className: "text-text-secondary" },
    { key: "web", word: t.wordWebOnly, items: diff.webOnly, className: "text-text-secondary" },
    { key: "deferred", word: t.wordDeferred, items: diff.deferred, className: "text-text-warning" },
  ].filter((group) => group.items.length > 0)
  return (
    <div data-slot="platform-differences" className="flex flex-col gap-sm">
      <h3 className="text-sm font-medium text-text-primary">{format(t.differsTitle, { platform: t.platformName[platform] })}</h3>
      {groups.length === 0 ? (
        <p className="text-sm text-text-secondary">{t.differsNone}</p>
      ) : (
        <ul className="grid gap-md sm:grid-cols-3">
          {groups.map((group) => (
            <li key={group.key} data-difference={group.key} className="flex flex-col gap-xs text-sm">
              <span className={cn("text-xs font-medium", group.className)}>{group.word}</span>
              <span className="font-mono text-xs text-text-primary">{group.items.join(", ")}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function SupportSection({ spec }: { spec: ComponentSpec }) {
  const t = useText()
  const lang = React.useContext(DocLang)
  const platform = React.useContext(DocPlatform)
  const platforms = nativePlatforms(spec)
  const columns = ["web", ...platforms] as DocsPlatform[]
  const rows = supportRows(spec, lang)
  const word: Record<SupportCell, string> = { yes: t.supportYes, deferred: t.supportDeferred, no: t.supportNo }
  const selected = (id: DocsPlatform) => id === platform && platform !== "web"
  return (
    <Section id="support">
      <p className="text-sm text-text-secondary">{t.supportIntro}</p>
      <div className="overflow-x-auto">
        <table data-slot="platform-support" className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border-strong font-mono text-xs text-text-tertiary">
              <th scope="col" className="py-sm pr-lg font-regular">{t.name}</th>
              {columns.map((id) => (
                <th key={id} scope="col" data-platform={id} className={cn("px-md py-sm font-regular", selected(id) && "bg-accent-muted text-text-on-muted")}>
                  {t.platformName[id]}
                  {id !== "web" && spec.native?.status?.[id] && (
                    <span data-slot="support-status" className="block text-text-tertiary">{t.nativeStatus[spec.native.status[id]!]}</span>
                  )}
                </th>
              ))}
              <th scope="col" className="py-sm pl-md font-regular">{t.supportNote}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.name}:${row.value ?? ""}`} data-support-row={row.value ? `${row.name}:${row.value}` : row.name} className="border-b border-border align-top">
                <td className={cn("py-sm pr-lg font-mono text-text-primary", row.value && "ps-lg")}>
                  {row.value ? (
                    <>
                      <span className="sr-only">{format(t.supportValueOf, { prop: row.name })}: </span>
                      {row.value}
                    </>
                  ) : (
                    row.name
                  )}
                </td>
                {columns.map((id) => (
                  <td key={id} data-platform={id} className={cn("px-md py-sm whitespace-nowrap text-text-secondary", selected(id) && "bg-accent-muted text-text-on-muted")}>
                    {word[row[id]]}
                  </td>
                ))}
                <td className="min-w-44 py-sm pl-md text-text-secondary">{row.notes.join(" ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  )
}

function NativeA11y({ spec, platform }: { spec: ComponentSpec; platform: NativePlatform }) {
  const t = useText()
  const a11y = spec.native?.a11y?.[platform]
  if (!a11y) return null
  const rows: [string, string][] =
    platform === "ios"
      ? [
          [t.a11yTraits, (spec.native!.a11y!.ios!.traits ?? []).join(", ") || t.a11yNone],
          [t.a11yLabel, spec.native!.a11y!.ios!.label ?? t.a11yNone],
          [t.a11yHint, spec.native!.a11y!.ios!.hint ?? t.a11yNone],
        ]
      : [[t.a11yRole, spec.native!.a11y!.android!.role ?? t.a11yNone]]
  return (
    <div data-slot="native-a11y" className="flex flex-col gap-sm">
      <h3 className="text-sm font-medium text-text-primary">{format(t.a11yPlatformTitle, { platform: t.platformName[platform] })}</h3>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <tbody>
            {rows.map(([key, value]) => (
              <tr key={key} className="border-b border-border">
                <th scope="row" className="py-sm pr-lg font-regular text-text-secondary">{key}</th>
                <td className="py-sm font-mono text-text-primary">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
