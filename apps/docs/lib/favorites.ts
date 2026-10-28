"use client"

import * as React from "react"

// Saved components and Pro items. They live in this browser's localStorage under one key that the docs and the Pro
// library (served from the same origin at /pro) both read and write, so one list holds both. Each entry carries what a
// card needs to draw it, so the favorites page can show a Pro item without loading the Pro catalog.

export const FAVORITES_KEY = "werewolf-favorites"
const CHANGE_EVENT = "werewolf-favorites-change"

export type FavoriteKind = "component" | "pro"

export type Favorite = {
  /** "component:button" or "pro:screens/activity". */
  id: string
  kind: FavoriteKind
  title: string
  description: string
  /** Path without the language prefix: "/components/button" or "/pro/screens/activity". */
  path: string
  /** A Pro item's category ("Dashboard"), shown on its card. */
  category?: string
  savedAt: number
}

const EMPTY: Favorite[] = []
let cache: { raw: string | null; list: Favorite[] } = { raw: null, list: EMPTY }

function isFavorite(value: unknown): value is Favorite {
  if (!value || typeof value !== "object") return false
  const entry = value as Record<string, unknown>
  return (
    typeof entry.id === "string" &&
    (entry.kind === "component" || entry.kind === "pro") &&
    typeof entry.title === "string" &&
    typeof entry.description === "string" &&
    typeof entry.path === "string" &&
    entry.path.startsWith("/") &&
    (entry.category === undefined || typeof entry.category === "string") &&
    typeof entry.savedAt === "number"
  )
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(FAVORITES_KEY)
  } catch {
    return null
  }
}

/** The saved list, newest first. Bad or missing data reads as an empty list. */
export function readFavorites(): Favorite[] {
  if (typeof window === "undefined") return EMPTY
  const raw = readRaw()
  if (raw === cache.raw) return cache.list
  let list = EMPTY
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : []
    if (Array.isArray(parsed)) list = parsed.filter(isFavorite).toSorted((a, b) => b.savedAt - a.savedAt)
  } catch {
    list = EMPTY
  }
  cache = { raw, list }
  return list
}

function write(list: Favorite[]) {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(list))
  } catch {
    // Storage is blocked (private mode, full quota): the change stays for this page only.
    cache = { raw: cache.raw, list }
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function toggleFavorite(entry: Omit<Favorite, "savedAt">): boolean {
  const list = readFavorites()
  const saved = list.some((item) => item.id === entry.id)
  write(saved ? list.filter((item) => item.id !== entry.id) : [{ ...entry, savedAt: Date.now() }, ...list])
  return !saved
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === FAVORITES_KEY) onChange()
  }
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener("storage", onStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener("storage", onStorage)
  }
}

/** The saved list. The server render and the first client render see an empty list, then the stored one. */
export function useFavorites(): Favorite[] {
  return React.useSyncExternalStore(subscribe, readFavorites, () => EMPTY)
}

export function useIsFavorite(id: string): boolean {
  return useFavorites().some((item) => item.id === id)
}
