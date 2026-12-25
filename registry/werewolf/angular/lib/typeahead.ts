import { DestroyRef, inject } from "@angular/core"

/** Letters add up to a search until this long passes without one, in ms. */
const WINDOW = 1000

/** Typing the start of an item's words finds it. Call it in a constructor. */
export function useTypeahead() {
  let search = ""
  let timer: ReturnType<typeof setTimeout> | undefined
  inject(DestroyRef).onDestroy(() => clearTimeout(timer))
  return {
    /** Something is being typed, so a space is part of it and not a press. */
    typing: () => search !== "",
    /** Adds a letter and returns the item it leads to. The search starts at `current` and goes round. */
    find<T>(letter: string, items: readonly T[], current: T | undefined, words: (item: T) => string): T | undefined {
      search += letter.toLowerCase()
      clearTimeout(timer)
      timer = setTimeout(() => (search = ""), WINDOW)
      // The same letter again steps through the items that start with it.
      const letters = Array.from(search)
      const text = letters.every((one) => one === letters[0]) ? letters[0] : search
      const from = Math.max(current === undefined ? 0 : items.indexOf(current), 0)
      const starts = [...items.slice(from), ...items.slice(0, from)].filter((item) => words(item).trim().toLowerCase().startsWith(text))
      return letters.length === 1 || text !== search ? starts.find((item) => item !== current) : starts[0]
    },
  }
}

/** True for a key that types a letter, and not a shortcut or a key such as Enter. */
export const isLetter = (event: KeyboardEvent) => event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey && !event.isComposing
