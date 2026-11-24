import { renderToStaticMarkup } from "react-dom/server"
import { expect, test } from "vitest"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { SPECS } from "@/lib/specs"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { renderJsx } from "@/lib/jsx-lite"

function tree(name: string, values = {}, lang: "en" | "vi" = "en") {
  return previewTree(SPECS[name], { ...defaultValues(controlsFor(SPECS[name])), ...values }, lang)
}

test("picker controls expose useful choices and leave the public API intact", () => {
  expect(controlsFor(SPECS["color-picker"]).map(c => c.name)).toEqual(["defaultValue", "variant", "triggerLabel", "size", "swatches", "disabled", "invalid"])
  expect(controlsFor(SPECS["date-picker"]).map(c => c.name)).toEqual(["mode", "disabled", "invalid", "numberOfMonths", "placeholder", "size"])
  for (const name of ["showHexField", "name", "onValueChange", "onOpenChange", "areaLabel"]) expect(SPECS["color-picker"].props[name]).toBeDefined()
  for (const name of ["locale", "minDate", "maxDate", "value", "onValueChange"]) expect(SPECS["date-picker"].props[name]).toBeDefined()
})

test("DatePicker derives locale, week start and range copy without fixing selection", () => {
  const code = previewCode(tree("date-picker", { mode: "range" }, "vi"))
  expect(code).toContain('import { vi as viLocale } from "react-day-picker/locale"')
  expect(code).toContain("locale={viLocale}")
  expect(code).toContain('placeholder="Chọn khoảng ngày"')
  expect(code).toContain('rangeStartLabel="bắt đầu khoảng ngày"')
  expect(code).not.toMatch(/weekStartsOn=|\bvalue=|defaultValue=|modal=/)
  expect(previewCode(tree("date-picker", { mode: "range" }))).toContain('placeholder="Pick a date range"')
})

test("ColorPicker supplies translated names and error copy while keeping hex entry enabled", () => {
  const code = previewCode(tree("color-picker", {}, "vi"))
  expect(code).toContain('aria-label="Màu thương hiệu"')
  expect(code).toContain('hueLabel="Sắc độ"')
  expect(code).toContain('hexError="Nhập mã màu hex hợp lệ."')
  expect(code).not.toMatch(/showHexField=|\bvalue=|\bopen=|defaultOpen=/)
})

test("icon-only ToggleGroup puts square sizing and names on items in both selection modes", () => {
  for (const type of ["single", "multiple"]) {
    const nodes = tree("toggle-group", { type, iconOnly: true, size: "xl" })
    const html = renderToStaticMarkup(<>{renderJsx(nodes, { components: scopeComponents, values: exampleHandlers })}</>)
    expect(html.match(/data-icon-only="true"/g)).toHaveLength(3)
    expect(html).toContain('aria-label="Align left"')
    expect(html.match(/width="20"/g)).toHaveLength(3)
    expect(html).not.toContain('iconOnly=')
  }
})
