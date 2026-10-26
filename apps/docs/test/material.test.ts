// @vitest-environment jsdom
// material-refract adds its edge refraction only under data-material-refract on the root, and only a runtime check
// for a Chromium engine sets it. @supports is never trusted for it: one engine reports support and then draws a hole.
import { afterEach, expect, test, vi } from "vitest"

import { enableMaterialRefraction, MATERIAL_REFRACT_ATTRIBUTE, refractMaterial, supportsMaterialRefraction } from "@/registry/werewolf/lib/material"

const setBrands = (brands: string[] | null) => {
  Object.defineProperty(navigator, "userAgentData", {
    configurable: true,
    value: brands ? { brands: brands.map((brand) => ({ brand, version: "1" })) } : undefined,
  })
}
const setSupports = (ok: boolean) => vi.stubGlobal("CSS", { supports: () => ok })

afterEach(() => {
  setBrands(null)
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.documentElement.removeAttribute(MATERIAL_REFRACT_ATTRIBUTE)
})

test("on in a Chromium engine with backdrop blur: the root gets data-material-refract", () => {
  setBrands(["Not A Brand", "Chromium"])
  setSupports(true)
  expect(supportsMaterialRefraction()).toBe(true)
  expect(enableMaterialRefraction()).toBe(true)
  expect(document.documentElement.hasAttribute("data-material-refract")).toBe(true)
})

test("off without the Chromium brand, even when @supports says yes", () => {
  setBrands(null)
  setSupports(true)
  document.documentElement.setAttribute(MATERIAL_REFRACT_ATTRIBUTE, "")
  expect(enableMaterialRefraction()).toBe(false)
  expect(document.documentElement.hasAttribute(MATERIAL_REFRACT_ATTRIBUTE)).toBe(false)
})

test("off in a Chromium engine without backdrop blur", () => {
  setBrands(["Chromium"])
  setSupports(false)
  expect(enableMaterialRefraction()).toBe(false)
})

test("a given root is marked instead of the document element", () => {
  setBrands(["Chromium"])
  setSupports(true)
  const root = document.createElement("div")
  expect(enableMaterialRefraction(root)).toBe(true)
  expect(root.hasAttribute(MATERIAL_REFRACT_ATTRIBUTE)).toBe(true)
  expect(document.documentElement.hasAttribute(MATERIAL_REFRACT_ATTRIBUTE)).toBe(false)
})

/** A sized element with rounded corners; jsdom has no layout or canvas, so both are stubbed. */
function sizedGlass(width: number, height: number) {
  const el = document.createElement("div")
  el.style.borderRadius = "16px"
  Object.defineProperty(el, "offsetWidth", { configurable: true, value: width })
  Object.defineProperty(el, "offsetHeight", { configurable: true, value: height })
  document.body.append(el)
  const images: ImageData[] = []
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => ({
    createImageData: (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: (image: ImageData) => images.push(image),
  }) as unknown as CanvasRenderingContext2D)
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,map")
  return { el, images }
}

test("refractMaterial: a displacement filter sized to the element, set on --werewolf-refract-filter, removed on cleanup", () => {
  setBrands(["Chromium"])
  setSupports(true)
  const { el, images } = sizedGlass(120, 48)
  const cleanup = refractMaterial(el)
  const value = el.style.getPropertyValue("--werewolf-refract-filter")
  const id = value.match(/^url\(#(.+)\)$/)?.[1]
  expect(id).toBeTruthy()
  const filter = document.getElementById(id!)!
  expect(filter.getAttribute("width")).toBe("120")
  expect(filter.getAttribute("height")).toBe("48")
  expect(filter.querySelector("feImage")?.getAttribute("href")).toBe("data:image/png;base64,map")
  // Bezel: a third of the shorter side (16px); strength two bezels, and the scale is twice the strength.
  expect(filter.querySelector("feDisplacementMap")?.getAttribute("scale")).toBe("64")
  // The map: no offset in the flat middle, an inward pull at the edge (red above 128 at the left edge).
  const map = images[0]
  const at = (x: number, y: number) => map.data[(y * map.width + x) * 4]
  expect(at(60, 24)).toBe(128)
  expect(at(0, 24)).toBeGreaterThan(200)
  expect(at(119, 24)).toBeLessThan(56)
  cleanup()
  expect(el.style.getPropertyValue("--werewolf-refract-filter")).toBe("")
  expect(document.getElementById(id!)).toBeNull()
  el.remove()
})

test("refractMaterial does nothing where refraction is off", () => {
  setBrands(null)
  setSupports(true)
  const { el } = sizedGlass(120, 48)
  const before = document.body.querySelectorAll("svg").length
  refractMaterial(el)()
  expect(el.style.getPropertyValue("--werewolf-refract-filter")).toBe("")
  expect(document.body.querySelectorAll("svg").length).toBe(before)
  el.remove()
})

test("no framework import: the helper runs anywhere", async () => {
  const { readFileSync } = await import("node:fs")
  const path = await import("node:path")
  const src = readFileSync(path.resolve(__dirname, "../../../registry/werewolf/lib/material.ts"), "utf8")
  expect(src).not.toMatch(/^import /m)
})
