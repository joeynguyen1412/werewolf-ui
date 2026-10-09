// @vitest-environment jsdom
// material-refract adds its edge refraction only under data-material-refract on the root, and only a runtime check
// for a Chromium engine sets it. @supports is never trusted for it: one engine reports support and then draws a hole.
import { afterEach, expect, test, vi } from "vitest"

import { enableMaterialRefraction, MATERIAL_REFRACT_ATTRIBUTE, supportsMaterialRefraction } from "@/registry/werewolf/lib/material"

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

test("no framework import: the helper runs anywhere", async () => {
  const { readFileSync } = await import("node:fs")
  const path = await import("node:path")
  const src = readFileSync(path.resolve(__dirname, "../../../registry/werewolf/lib/material.ts"), "utf8")
  expect(src).not.toMatch(/^import /m)
})
