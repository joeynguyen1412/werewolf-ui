import { describe, expect, test } from "vitest"

import {
  DEFAULT_SEED,
  RADIUS_LEVELS,
  TINT_STEPS,
  hasHue,
  isDefaultSeed,
  prefsFromSeed,
  seedFromPrefs,
  themeCommand,
} from "@/lib/theme-defaults"

const hex = (digits: string) => `#${digits}`

describe("theme choices", () => {
  test("four radius levels from square to round, and three tint steps", () => {
    expect(RADIUS_LEVELS).toEqual(["sharp", "default", "round", "pill"])
    expect(TINT_STEPS).toEqual([0, 0.5, 1])
    expect(DEFAULT_SEED).toEqual({ accent: hex("111111"), "gray-tint": 0, "radius-base": "default" })
  })

  test("an exact gray has no hue; anything else has one", () => {
    for (const gray of ["111111", "808080", "ffffff", "000000"]) expect(hasHue(hex(gray)), gray).toBe(false)
    for (const color of ["12161d", "111112", "fefeff", "7c5cff"]) expect(hasHue(hex(color)), color).toBe(true)
  })
})

describe("stored choices", () => {
  test("nothing stored is the default seed", () => {
    expect(seedFromPrefs({})).toEqual(DEFAULT_SEED)
    expect(isDefaultSeed(seedFromPrefs({}))).toBe(true)
  })

  test("a seed that differs from the default in any one choice is not the default seed", () => {
    expect(isDefaultSeed({ ...DEFAULT_SEED, accent: hex("7c5cff") })).toBe(false)
    expect(isDefaultSeed({ ...DEFAULT_SEED, "gray-tint": 0.5 })).toBe(false)
    expect(isDefaultSeed({ ...DEFAULT_SEED, "radius-base": "round" })).toBe(false)
  })

  test("a stored tint is read from 0 to 1 inclusive; anything outside falls back to the default", () => {
    expect(seedFromPrefs({ tint: 0 })["gray-tint"]).toBe(0)
    expect(seedFromPrefs({ tint: 1 })["gray-tint"]).toBe(1)
    for (const tint of [-0.1, 1.01, Number.NaN]) {
      expect(seedFromPrefs({ tint })["gray-tint"], String(tint)).toBe(DEFAULT_SEED["gray-tint"])
    }
  })

  test("valid choices are read, lowercased where needed", () => {
    expect(seedFromPrefs({ accent: hex("7C5CFF"), tint: 0.5, radius: "round" })).toEqual({
      accent: hex("7c5cff"),
      "gray-tint": 0.5,
      "radius-base": "round",
    })
  })

  test("malformed choices fall back to the default seed's value one by one", () => {
    expect(seedFromPrefs({ accent: "blue", tint: 7, radius: "rounded" })).toEqual(DEFAULT_SEED)
    expect(seedFromPrefs({ accent: hex("e5484d"), tint: "0.5", radius: 3 })).toEqual({
      ...DEFAULT_SEED,
      accent: hex("e5484d"),
    })
  })

  test("a value equal to the default is stored as empty, so the site follows a future default", () => {
    expect(prefsFromSeed(DEFAULT_SEED)).toEqual({ accent: "", tint: null, radius: "" })
    expect(prefsFromSeed({ accent: hex("7c5cff"), "gray-tint": 1, "radius-base": "pill" })).toEqual({
      accent: hex("7c5cff"),
      tint: 1,
      radius: "pill",
    })
    expect(seedFromPrefs(prefsFromSeed({ accent: hex("7c5cff"), "gray-tint": 0.5, "radius-base": "sharp" }))).toEqual({
      accent: hex("7c5cff"),
      "gray-tint": 0.5,
      "radius-base": "sharp",
    })
  })
})

describe("the copied command", () => {
  test("always carries all three choices", () => {
    expect(themeCommand(DEFAULT_SEED)).toBe(`npx werewolf-ui theme --accent "${hex("111111")}" --gray-tint 0 --radius-base default`)
    expect(themeCommand({ accent: hex("7c5cff"), "gray-tint": 0.5, "radius-base": "round" })).toBe(
      `npx werewolf-ui theme --accent "${hex("7c5cff")}" --gray-tint 0.5 --radius-base round`
    )
  })
})
