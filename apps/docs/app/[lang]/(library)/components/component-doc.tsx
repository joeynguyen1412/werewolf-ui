"use client"

import * as React from "react"
import { IconCircleCheck, IconCircleX } from "@tabler/icons-react"

import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Image } from "@/registry/werewolf/ui/image"
import { Input } from "@/registry/werewolf/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/werewolf/ui/select"
import { Switch } from "@/registry/werewolf/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import { cn } from "@/registry/werewolf/lib/utils"
import type { ComponentSpec } from "@/lib/spec"
import { exampleId, sectionsFor, variantId, type SectionId } from "@/lib/doc-sections"
import { usage } from "@/lib/usage"
import { dependencyCountFor } from "@/lib/dependency-counts"
import { localizeCode, localizeData, localizeValues, sampleText } from "@/lib/dictionaries/samples"
import { responsiveExamples } from "@/lib/responsive-examples"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { useExampleValues } from "@/lib/example-state"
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
import { CodeBlock as SharedCodeBlock, CopyButton as SharedCopyButton } from "@/components/code-block"
import { Inline } from "@/components/doc-view"
import { FitStage } from "@/components/fit-stage"
import { format, getDictionary } from "@/lib/dictionaries"
import { installCommand } from "@/lib/docs/release"
import { previewLabels } from "@/lib/dictionaries/preview-labels"
import type { Lang } from "@/lib/i18n"
import {
  deferredComponentNote,
  exampleCode,
  nativeInstallCommand,
  nativePlatforms,
  propNotes,
  type DocsPlatform,
} from "@/lib/native-page"
import type { NativeShot } from "@/lib/native-shots"
import { OnThisPage } from "@/components/on-this-page"

// Headings clear the sticky bar (settings from md, the menu bar below md) when reached through an anchor link.
const anchorClassName = "scroll-mt-[calc(var(--site-header-height,8rem)+var(--size-element-lg)+var(--spacing-lg))] md:scroll-mt-[calc(var(--site-header-height,8rem)+var(--spacing-lg))]"

const DocText = React.createContext(getDictionary("en").componentDoc)
const useText = () => React.useContext(DocText)
const DocLang = React.createContext<Lang>("en")
const DocPlatform = React.createContext<DocsPlatform>("web")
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
  shots = [],
}: {
  spec: ComponentSpec
  lang?: Lang
  usage?: { when: string[]; whenNot: string[] }
  shots?: NativeShot[]
}) {
  const dict = getDictionary(lang)
  const sections = sectionsFor(spec, dict.componentDoc.sections)
  const shown = new Set(sections.map((s) => s.id))
  const pageUsage = usageText ?? usage[spec.name] ?? { when: [], whenNot: [] }
  const [platform, setPlatform] = React.useState<DocsPlatform>("web")
  const platforms = nativePlatforms(spec)
  const t = dict.componentDoc
  return (
    <DocLang.Provider value={lang}>
    <DocPlatform.Provider value={platform}>
    <DocUsage.Provider value={pageUsage}>
    <DocText.Provider value={t}>
      <div data-slot="component-doc" className="flex gap-2xl">
        <main className="flex min-w-0 flex-1 flex-col gap-3xl">
          {/* The name large, what it is below it, both at the full content width. */}
          <header className="flex flex-col gap-md">
            <h1 className="min-w-0 font-display text-display-1 text-balance break-words">{spec.title}</h1>
            <div className="flex min-w-0 flex-col gap-md">
              <p className="text-body text-text-secondary">{spec.description}</p>
              <DependencyBadges name={spec.name} />
              {platforms.length > 0 && (
                <div className="flex flex-wrap items-center gap-sm">
                  <ToggleGroup
                    type="single"
                    size="sm"
                    variant="outline"
                    value={platform}
                    onValueChange={(value) => {
                      if (value === "web" || value === "ios" || value === "android") setPlatform(value)
                    }}
                    aria-label={t.platform}
                    data-slot="platform-switch"
                  >
                    <ToggleGroupItem value="web">{t.platformName.web}</ToggleGroupItem>
                    {platforms.map((id) => (
                      <ToggleGroupItem key={id} value={id}>
                        {t.platformName[id]}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                  {platforms.map((id) => (
                    <Badge key={id} variant="outline">
                      {format(t.nativeBadge, {
                        platform: t.platformName[id],
                        status: t.nativeStatus[spec.native!.status![id]!],
                      })}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </header>

          {shown.has("preview") && <PreviewSection spec={spec} />}
          {shown.has("usage") && <UsageSection spec={spec} shots={shots} />}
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
    </DocUsage.Provider>
    </DocPlatform.Provider>
    </DocLang.Provider>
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

function UsageSection({ spec, shots }: { spec: ComponentSpec; shots: NativeShot[] }) {
  const t = useText()
  const platform = React.useContext(DocPlatform)
  const { when, whenNot } = React.useContext(DocUsage) ?? { when: [], whenNot: [] }
  const examples =
    platform === "web"
      ? []
      : (spec.native?.examples ?? []).flatMap((example, index) => {
          const code = exampleCode(example, platform)
          return code ? [{ key: example.title + "-" + index, title: example.title, code }] : []
        })
  const images = platform === "web" ? [] : shots.filter((shot) => shot.platform === platform)
  return (
    <Section id="usage">
      <div className="grid gap-xl md:grid-cols-2">
        <ListBlock title={t.whenToUse} items={when} />
        <ListBlock title={t.whenNotToUse} items={whenNot} />
      </div>
      {images.map((shot) => (
        <Image
          key={shot.src}
          src={shot.src}
          alt={format(t.nativeShot, {
            title: spec.title,
            platform: t.platformName[shot.platform],
            theme: t.themeName[shot.theme],
          })}
          className="h-auto w-full border border-border [&_[data-slot=image-full]]:h-auto [&_[data-slot=image-full]]:w-full [&_[data-slot=image-full]]:object-contain"
        />
      ))}
      {examples.map((example) => (
        <div key={example.key} className="flex flex-col gap-sm">
          <h3 className="text-sm font-medium text-text-primary">{example.title}</h3>
          <SharedCodeBlock
            code={example.code}
            lang="text"
            aria-label={example.title}
            labels={{ copy: t.copy, copied: t.copied }}
          />
        </div>
      ))}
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
  const variants = React.useMemo(() => variantTrees(spec, prop, lang), [spec, prop, lang])
  const all = variants.flatMap((v) => v.tree)
  const code = previewCode(all, lang)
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
 * A demo and its code as the two tabs of one cell. Copy sits on the tab row, outside the panels, so it shows on both
 * tabs and stays the cell's only copy button. The tab list is named by the heading above the cell.
 */
function DemoCell({ code, labelledBy, children }: { code: string; labelledBy: string; children: React.ReactNode }) {
  const t = useText()
  return (
    <Tabs defaultValue="preview" className="gap-0 overflow-hidden rounded-container border border-border bg-background-page">
      <div className="flex items-center justify-between gap-md border-b border-border px-md py-sm">
        <TabsList variant="segmented" size="sm" aria-labelledby={labelledBy}>
          <TabsTrigger value="preview">{t.previewTab}</TabsTrigger>
          <TabsTrigger value="code">{t.codeTab}</TabsTrigger>
        </TabsList>
        <CopyButton code={code} />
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
          <SharedCodeBlock code={code} lang="tsx" labels={{ copy: t.copy, copied: t.copied }} copyVisible={false} className="h-full rounded-none border-0" />
        </TabsContent>
      </div>
    </Tabs>
  )
}

function PreviewSection({ spec }: { spec: ComponentSpec }) {
  const t = useText()
  const lang = React.useContext(DocLang)
  const controls = React.useMemo(() => controlsFor(spec), [spec])
  const defaults = React.useMemo(() => localizeValues(defaultValues(controls), controls, lang), [controls, lang])
  const [values, setValues] = React.useState<Values>(defaults)
  const inactive = inactiveControls(spec.name, values)
  const tree = previewTree(spec, values, lang)
  const code = previewCode(tree, lang)
  const example = useExampleValues(true, lang)
  // Something shown by state (a toast that closed on its own) shows again when a control changes.
  React.useEffect(() => {
    example.values.setOpen(true)
    example.setAlertVisible(true)
  }, [values, example.values.setOpen, example.setAlertVisible])

  const reset = () => setValues(defaults)
  const widePreview = spec.name === "sidebar" || spec.name === "bottom-nav" || spec.name === "chart"

  // The props panel is part of the Preview tab, so the Code tab gets the full width of the cell. Values live here,
  // so they survive a switch to Code and back.
  return (
    <Section id="preview">
      <DemoCell code={code} labelledBy="preview">
        {/* A component with nothing to change in its preview (Breadcrumb) gets no panel, and the demo the full width. */}
        <div className={cn("grid grid-cols-[minmax(0,1fr)]", controls.length > 0 && !widePreview && "lg:grid-cols-[minmax(0,1fr)_280px]")}>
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
              controls={controls}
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
  values,
  inactive,
  onChange,
  onReset,
  className,
}: {
  component: string
  controls: Control[]
  values: Values
  inactive: Set<string>
  onChange: (v: Values) => void
  onReset: () => void
  className?: string
}) {
  const t = useText()
  return (
    <div className={cn("flex flex-col gap-md p-md", className)}>
      <div className="flex items-center justify-between gap-sm">
        <p className="text-sm font-medium text-text-primary">{t.propsPanel}</p>
        <Button type="button" variant="secondary" size="md" onClick={onReset}>
          {t.reset}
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
        })}
      </ul>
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
        <ExampleCard key={example.anchor ?? example.title} title={example.title} anchor={example.anchor} description={example.description} code={example.code} />
      ))}
    </Section>
  )
}

function ExampleCard({ title, anchor, description, code }: { title: string; anchor?: string; description?: string; code: string }) {
  const t = useText()
  const lang = React.useContext(DocLang)
  const source = React.useMemo(() => localizeCode(code, lang), [code, lang])
  const tree = React.useMemo(() => responsiveExamples(parseJsx(source)), [source])
  // Only the bottom-nav canvas is wider than a phone cell; it scales as a whole instead of scrolling.
  const fits = React.useMemo(() => tree.some((n) => n.type === "element" && n.props["data-slot"] === "bottom-nav-preview"), [tree])
  const example = useExampleValues(true, lang)
  const id = exampleId(anchor ?? title)
  return (
    <div className="flex flex-col gap-md">
      <div className="flex flex-col gap-xs">
        <h3 data-doc-heading id={id} className={cn(anchorClassName, "text-sm font-medium text-text-primary")}>
          {title}
        </h3>
        {description && <p className="text-sm text-text-secondary">{description}</p>}
      </div>
      <DemoCell code={previewCode(tree, lang)} labelledBy={id}>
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
  const t = useText()
  const lang = React.useContext(DocLang)
  const rows = Object.entries(spec.props)
  const slots = Object.entries(spec.slots ?? {})
  const componentNote = deferredComponentNote(spec, lang)
  return (
    <Section id="props">
      {rows.length > 0 && (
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
                  <td className="py-sm text-text-secondary">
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
      )}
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
  const t = useText()
  const { role, keyboard, notes } = spec.a11y
  return (
    <Section id="a11y">
      <p className="text-sm text-text-secondary">
        {t.role}: <code className="font-mono text-text-primary">{role}</code>
      </p>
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
  const t = useText()
  if (!items.length) return null
  const Icon = kind === "do" ? IconCircleCheck : IconCircleX
  return (
    <div
      className={cn(
        "flex flex-col gap-md rounded-container border p-lg",
        kind === "do" ? "border-border-success" : "border-border-danger"
      )}
    >
      <h3 className="flex items-center gap-sm text-sm font-medium text-text-primary">
        <Icon
          size={16}
         
          aria-hidden
          className={kind === "do" ? "text-text-success" : "text-text-danger"}
        />
        {kind === "do" ? t.do : t.dont}
      </h3>
      <ul className="flex list-disc flex-col gap-sm pl-lg text-sm text-text-secondary">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

function DependencyBadges({ name }: { name: string }) {
  const t = useText().dependencies
  const { npm, registry } = dependencyCountFor(name)
  return (
    <ul aria-label={t.label} data-slot="dependency-badges" className="flex flex-wrap gap-xs">
      <li>
        <Badge variant="outline" data-dependency="npm">{format(t.npm, npm)}</Badge>
      </li>
      <li>
        <Badge variant="outline" data-dependency="registry">{format(t.registry, registry)}</Badge>
      </li>
    </ul>
  )
}

function InstallSection({ name }: { name: string }) {
  const t = useText()
  const lang = React.useContext(DocLang)
  const platform = React.useContext(DocPlatform)
  const code = platform === "web" ? installCommand(name) : nativeInstallCommand(name, platform)
  const note = platform === "web" ? t.installNote : format(t.installNoteNative, { platform })
  return (
    <Section id="install" className="gap-sm">
      <CodeBlock code={code} />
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
