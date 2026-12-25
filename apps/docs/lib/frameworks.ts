import * as React from "react"

import type { ComponentSpec } from "@/lib/spec"
import type { BrandName } from "@/registry/werewolf/lib/logo-data"
import { nativePlatforms, type DocsPlatform } from "@/lib/native-page"
import { hasAngular, hasSvelte, hasVue } from "@/lib/framework-support"

/**
 * The frameworks a Code tab can show. The Preview tab always renders React; the Code tab lists every framework that has
 * code for the cell, in this order. Vue, Svelte and Angular are the other web frameworks: their code is printed from the
 * same tree as React's (lib/vue-code.ts, lib/svelte-code.ts, lib/angular-code.ts). Another (Solid) is one more entry
 * here, with `platform: "web"`, its mark in Logo, plus the code it prints. `logo` is the framework's own mark (Joey,
 * 2026-12-19: real marks only, never an icon or a drawing); SwiftUI has no mark of its own there, so it shows Swift's.
 */
export const FRAMEWORKS = [
  { id: "react", name: "React", logo: "react", language: "TSX", codeLang: "tsx", platform: "web" },
  { id: "vue", name: "Vue", logo: "vuedotjs", language: "Vue", codeLang: "vue", platform: "web" },
  { id: "svelte", name: "Svelte", logo: "svelte", language: "Svelte", codeLang: "svelte", platform: "web" },
  { id: "angular", name: "Angular", logo: "angular", language: "TypeScript", codeLang: "angular", platform: "web" },
  { id: "swiftui", name: "SwiftUI", logo: "swift", language: "Swift", codeLang: "text", platform: "ios" },
  { id: "compose", name: "Compose", logo: "jetpackcompose", language: "Kotlin", codeLang: "text", platform: "android" },
] as const satisfies readonly { id: string; name: string; logo: BrandName; language: string; codeLang: string; platform: DocsPlatform }[]

export type Framework = (typeof FRAMEWORKS)[number]
export type FrameworkId = Framework["id"]
/** The code a cell shows per framework. React is always there; a framework without code for the cell is left out. */
export type FrameworkCode = { react: string } & Partial<Record<Exclude<FrameworkId, "react">, string>>

export const DEFAULT_FRAMEWORK: FrameworkId = "react"

export function frameworkById(id: FrameworkId): Framework {
  return FRAMEWORKS.find((framework) => framework.id === id)!
}

export function isFrameworkId(value: unknown): value is FrameworkId {
  return FRAMEWORKS.some((framework) => framework.id === value)
}

const WEB_VERSION: Partial<Record<FrameworkId, (spec: ComponentSpec) => boolean>> = { vue: hasVue, svelte: hasSvelte, angular: hasAngular }

/**
 * The frameworks a component page offers: React, the other web frameworks the component has a version in, then a native
 * framework for each platform the spec generates.
 */
export function frameworksFor(spec: ComponentSpec): FrameworkId[] {
  const platforms = new Set<DocsPlatform>(["web", ...nativePlatforms(spec)])
  return FRAMEWORKS.filter((framework) => WEB_VERSION[framework.id]?.(spec) ?? platforms.has(framework.platform)).map((framework) => framework.id)
}

/** The frameworks a cell lists, in FRAMEWORKS order. */
export function frameworksIn(code: FrameworkCode): FrameworkId[] {
  return FRAMEWORKS.filter((framework) => code[framework.id] !== undefined).map((framework) => framework.id)
}

const STORAGE_KEY = "werewolf-docs-framework"
const listeners = new Set<() => void>()
let current: FrameworkId | null = null

function read(): FrameworkId {
  if (current) return current
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    current = isFrameworkId(stored) ? stored : DEFAULT_FRAMEWORK
  } catch {
    current = DEFAULT_FRAMEWORK
  }
  return current
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Sets the framework every Code tab shows, on this page and the next. */
export function setFramework(id: FrameworkId) {
  current = id
  try {
    window.localStorage.setItem(STORAGE_KEY, id)
  } catch {
    // A browser that refuses storage still switches the page; the choice is only lost on the next page.
  }
  for (const listener of listeners) listener()
}

/** Test seam: forgets the in-memory choice, so a test starts from storage again. */
export function resetFrameworkChoice() {
  current = null
  for (const listener of listeners) listener()
}

/**
 * The framework the reader picked in any Code tab. The server and the first client render use React, so the markup
 * matches; the stored choice takes over after hydration.
 */
export function useFramework(): FrameworkId {
  return React.useSyncExternalStore(subscribe, read, () => DEFAULT_FRAMEWORK)
}
