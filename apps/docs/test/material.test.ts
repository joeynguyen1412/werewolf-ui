// @vitest-environment jsdom
// Liquid glass optics:
// - Edge refraction (--werewolf-refract-filter) runs only in Chromium under data-material-refract on the root.
// - Directional 45deg/225deg specular rim (--werewolf-material-rim + data-material-rim) runs in every browser.
import { afterEach, expect, test, vi } from "vitest"

import {
  enableMaterialRefraction,
  MATERIAL_REFRACT_ATTRIBUTE,
  MATERIAL_RIM_ATTRIBUTE,
  observeMaterialRefraction,
  refractMaterial,
  supportsMaterialRefraction,
} from "@/registry/werewolf/lib/material"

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

test("refractMaterial in Chromium: builds shared-defs chromatic dispersion filter and directional specular rim, cleans up", () => {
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
  // Two wide-gamut-safe grayscale axis maps (X and Y).
  expect(filter.querySelectorAll("feImage").length).toBe(2)
  // Default chromatic dispersion splits into 3 displacement channels (R, G, B) recombined with screen blend.
  expect(filter.querySelectorAll("feDisplacementMap").length).toBe(3)
  expect(filter.querySelectorAll("feBlend").length).toBe(2)
  // Directional 45deg/225deg rim is painted and data-material-rim suppresses static double borders.
  expect(el.style.getPropertyValue("--werewolf-material-rim")).toContain("data:image/png;base64,map")
  expect(el.hasAttribute(MATERIAL_RIM_ATTRIBUTE)).toBe(true)
  // Axis map X (images[1], after rim images[0]): neutral 128 in flat middle, inward pull at edges, grayscale opaque.
  const mapX = images[1]
  const at = (img: ImageData, x: number, y: number, c = 0) => img.data[(y * img.width + x) * 4 + c]
  expect(at(mapX, 60, 24)).toBe(128)
  expect(at(mapX, 1, 24)).toBeGreaterThan(190)
  expect(at(mapX, 118, 24)).toBeLessThan(66)
  expect(at(mapX, 1, 24, 0)).toBe(at(mapX, 1, 24, 1))
  expect(at(mapX, 1, 24, 3)).toBe(255)
  cleanup()
  expect(el.style.getPropertyValue("--werewolf-refract-filter")).toBe("")
  expect(el.style.getPropertyValue("--werewolf-material-rim")).toBe("")
  expect(el.hasAttribute(MATERIAL_RIM_ATTRIBUTE)).toBe(false)
  expect(document.getElementById(id!)).toBeNull()
  el.remove()
})

test("refractMaterial mounts once per element when a component and the page observer both mount it", () => {
  setBrands(["Chromium"])
  setSupports(true)
  const { el } = sizedGlass(120, 48)
  const filtersBefore = document.querySelectorAll("filter").length
  const first = refractMaterial(el)
  const second = refractMaterial(el)
  expect(document.querySelectorAll("filter").length).toBe(filtersBefore + 1)
  first()
  first()
  // The second caller still holds it, so the optics stay.
  expect(el.hasAttribute(MATERIAL_RIM_ATTRIBUTE)).toBe(true)
  second()
  expect(el.hasAttribute(MATERIAL_RIM_ATTRIBUTE)).toBe(false)
  expect(document.querySelectorAll("filter").length).toBe(filtersBefore)
  el.remove()
})

test("refractMaterial with dispersion=0 uses a single displacement pass", () => {
  setBrands(["Chromium"])
  setSupports(true)
  const { el } = sizedGlass(120, 48)
  const cleanup = refractMaterial(el, { bezel: 16, strength: 32, dispersion: 0, rim: false })
  const id = el.style.getPropertyValue("--werewolf-refract-filter").match(/^url\(#(.+)\)$/)?.[1]
  const filter = document.getElementById(id!)!
  expect(filter.querySelectorAll("feDisplacementMap").length).toBe(1)
  expect(filter.querySelector("feDisplacementMap")?.getAttribute("scale")).toBe("64")
  expect(el.hasAttribute(MATERIAL_RIM_ATTRIBUTE)).toBe(false)
  cleanup()
  el.remove()
})

test("refractMaterial outside Chromium skips SVG filter but still paints directional specular rim", () => {
  setBrands(null)
  setSupports(true)
  const { el } = sizedGlass(120, 48)
  const before = document.body.querySelectorAll("filter").length
  const cleanup = refractMaterial(el)
  expect(el.style.getPropertyValue("--werewolf-refract-filter")).toBe("")
  expect(document.body.querySelectorAll("filter").length).toBe(before)
  expect(el.hasAttribute(MATERIAL_RIM_ATTRIBUTE)).toBe(true)
  expect(el.style.getPropertyValue("--werewolf-material-rim")).toContain("data:image/png;base64,map")
  cleanup()
  expect(el.hasAttribute(MATERIAL_RIM_ATTRIBUTE)).toBe(false)
  el.remove()
})

test("observeMaterialRefraction auto-mounts on material-chrome elements and cleans up", () => {
  setBrands(["Chromium"])
  setSupports(true)
  const root = document.createElement("div")
  const btn = document.createElement("button")
  btn.className = "material-chrome"
  btn.style.borderRadius = "14px"
  Object.defineProperty(btn, "offsetWidth", { configurable: true, value: 100 })
  Object.defineProperty(btn, "offsetHeight", { configurable: true, value: 36 })
  root.append(btn)
  document.body.append(root)
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => ({
    createImageData: (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: () => {},
  }) as unknown as CanvasRenderingContext2D)
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,obs")

  const stop = observeMaterialRefraction(root)
  expect(btn.hasAttribute(MATERIAL_RIM_ATTRIBUTE)).toBe(true)
  expect(btn.style.getPropertyValue("--werewolf-refract-filter")).toMatch(/^url\(#werewolf-refract-\d+\)$/)
  stop()
  expect(btn.hasAttribute(MATERIAL_RIM_ATTRIBUTE)).toBe(false)
  expect(btn.style.getPropertyValue("--werewolf-refract-filter")).toBe("")
  root.remove()
})

test("no framework import: the helper runs anywhere", async () => {
  const { readFileSync } = await import("node:fs")
  const path = await import("node:path")
  const src = readFileSync(path.resolve(__dirname, "../../../registry/werewolf/lib/material.ts"), "utf8")
  expect(src).not.toMatch(/^import /m)
})
