import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { getDictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { componentPath, components, firstSentence } from "@/lib/nav"
import { pageMetadata } from "@/lib/seo"
import type { ComponentSpec } from "@/lib/spec"
import { ComponentDoc } from "../component-doc"

import accordionSpec from "@/specs/accordion.spec.json"
import alertDialogSpec from "@/specs/alert-dialog.spec.json"
import avatarSpec from "@/specs/avatar.spec.json"
import badgeSpec from "@/specs/badge.spec.json"
import breadcrumbSpec from "@/specs/breadcrumb.spec.json"
import buttonSpec from "@/specs/button.spec.json"
import calendarSpec from "@/specs/calendar.spec.json"
import cardSpec from "@/specs/card.spec.json"
import checkboxSpec from "@/specs/checkbox.spec.json"
import colorPickerSpec from "@/specs/color-picker.spec.json"
import comboboxSpec from "@/specs/combobox.spec.json"
import datePickerSpec from "@/specs/date-picker.spec.json"
import dialogSpec from "@/specs/dialog.spec.json"
import dropdownMenuSpec from "@/specs/dropdown-menu.spec.json"
import fieldSpec from "@/specs/field.spec.json"
import inputSpec from "@/specs/input.spec.json"
import labelSpec from "@/specs/label.spec.json"
import metadataSpec from "@/specs/metadata.spec.json"
import paginationSpec from "@/specs/pagination.spec.json"
import popoverSpec from "@/specs/popover.spec.json"
import progressSpec from "@/specs/progress.spec.json"
import radioGroupSpec from "@/specs/radio-group.spec.json"
import selectSpec from "@/specs/select.spec.json"
import separatorSpec from "@/specs/separator.spec.json"
import sheetSpec from "@/specs/sheet.spec.json"
import sidebarSpec from "@/specs/sidebar.spec.json"
import skeletonSpec from "@/specs/skeleton.spec.json"
import sliderSpec from "@/specs/slider.spec.json"
import spinnerSpec from "@/specs/spinner.spec.json"
import switchSpec from "@/specs/switch.spec.json"
import tableSpec from "@/specs/table.spec.json"
import tabsSpec from "@/specs/tabs.spec.json"
import textareaSpec from "@/specs/textarea.spec.json"
import toastSpec from "@/specs/toast.spec.json"
import tokenSpec from "@/specs/token.spec.json"
import tokenizerSpec from "@/specs/tokenizer.spec.json"
import tooltipSpec from "@/specs/tooltip.spec.json"

export const dynamicParams = false

const SPECS: Record<string, ComponentSpec> = {
  accordion: accordionSpec as ComponentSpec,
  "alert-dialog": alertDialogSpec as ComponentSpec,
  avatar: avatarSpec as ComponentSpec,
  badge: badgeSpec as ComponentSpec,
  breadcrumb: breadcrumbSpec as ComponentSpec,
  button: buttonSpec as ComponentSpec,
  calendar: calendarSpec as ComponentSpec,
  card: cardSpec as ComponentSpec,
  checkbox: checkboxSpec as ComponentSpec,
  "color-picker": colorPickerSpec as ComponentSpec,
  combobox: comboboxSpec as ComponentSpec,
  "date-picker": datePickerSpec as ComponentSpec,
  dialog: dialogSpec as ComponentSpec,
  "dropdown-menu": dropdownMenuSpec as ComponentSpec,
  field: fieldSpec as ComponentSpec,
  input: inputSpec as ComponentSpec,
  label: labelSpec as ComponentSpec,
  metadata: metadataSpec as ComponentSpec,
  pagination: paginationSpec as ComponentSpec,
  popover: popoverSpec as ComponentSpec,
  progress: progressSpec as ComponentSpec,
  "radio-group": radioGroupSpec as ComponentSpec,
  select: selectSpec as ComponentSpec,
  separator: separatorSpec as ComponentSpec,
  // Its compound variants bind a different corner per side, so the JSON type is a union and needs the wider cast.
  sheet: sheetSpec as unknown as ComponentSpec,
  sidebar: sidebarSpec as ComponentSpec,
  skeleton: skeletonSpec as ComponentSpec,
  slider: sliderSpec as ComponentSpec,
  spinner: spinnerSpec as ComponentSpec,
  switch: switchSpec as ComponentSpec,
  table: tableSpec as ComponentSpec,
  tabs: tabsSpec as ComponentSpec,
  textarea: textareaSpec as ComponentSpec,
  toast: toastSpec as ComponentSpec,
  token: tokenSpec as ComponentSpec,
  tokenizer: tokenizerSpec as ComponentSpec,
  tooltip: tooltipSpec as ComponentSpec,
}

export function generateStaticParams() {
  return components.map((c) => ({ name: c.name }))
}

type Props = { params: Promise<{ lang: string; name: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, name } = await params
  const component = components.find((c) => c.name === name)
  if (!component) return { title: "Not found" }
  return pageMetadata({
    lang: lang as Lang,
    path: componentPath(name),
    title: `${component.title} · ${getDictionary(lang as Lang).titles.suffix}`,
    description: firstSentence(component.description),
  })
}

export default async function ComponentPage({ params }: Props) {
  const { lang, name } = await params
  const component = components.find((c) => c.name === name)
  const spec = SPECS[name]
  if (!component || !spec) notFound()

  return <ComponentDoc spec={spec} lang={lang as Lang} />
}
