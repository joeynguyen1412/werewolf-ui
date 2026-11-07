"use client"

import * as React from "react"
import {
  IconApple,
  IconSoccer,
  IconLightbulb,
  IconClock,
  IconRaisedHand,
  IconHeart,
  IconSmile,
  IconPaw,
  IconPlane,
  IconSearch,
  type IconComponent,
} from "@/registry/werewolf/lib/icons"

import { EMOJI_CATEGORIES, type Emoji, type EmojiCategory } from "@/registry/werewolf/lib/emoji-data"
import { cn } from "@/registry/werewolf/lib/utils"
import { Input } from "@/registry/werewolf/ui/input"

export type { Emoji, EmojiCategory }

export type EmojiPickerLabels = {
  /** Names the picker. Default "Emoji". */
  picker?: string
  /** Names the search field. Default "Search emoji". */
  search?: string
  /** The hint in the empty search field. Default "Search". */
  searchPlaceholder?: string
  /** Names the row of category buttons. Default "Emoji categories". */
  categories?: string
  /** The heading of the frequent section. Default "Frequently used". */
  frequent?: string
  /** The heading of the search results. Default "Results". */
  results?: string
  /** Shown when nothing matches the search. Default "No emoji found". */
  empty?: string
}

// Token bindings mirror components/emoji-picker.spec.json. A search field, a row of category buttons and a scrolling
// grid of emoji in sections, with a preview of the emoji under the pointer or the focus. One emoji is in the tab order;
// the arrow keys move through the grid. It has no frame of its own: put it in a Popover or a Card.
export const emojiPickerRootClassName = "flex w-72 max-w-full min-w-0 flex-col gap-sm font-sans"
export const emojiPickerNavClassName = "flex items-center justify-between gap-2xs"
export const emojiPickerCategoryClassName = cn(
  "relative inline-flex size-element-sm shrink-0 items-center justify-center rounded-element text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard hover:overlay-hover hover:text-icon-primary active:overlay-pressed",
  "outline-hidden focus-visible:focus-ring",
  "data-current:bg-accent-muted data-current:text-icon-accent"
)
export const emojiPickerViewportClassName = "h-64 overflow-y-auto overscroll-contain rounded-container outline-hidden"
export const emojiPickerSectionClassName = "flex flex-col gap-xs pb-sm"
export const emojiPickerHeadingClassName = "text-xs font-medium text-text-secondary"
export const emojiPickerGridClassName = "grid"
// One emoji: the size of an md control, the glyph at the xl text size.
export const emojiPickerItemClassName = cn(
  "inline-flex size-element-md items-center justify-center rounded-element text-xl leading-none select-none",
  "transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring"
)
export const emojiPickerEmptyClassName = "flex h-full items-center justify-center text-sm text-text-secondary"
export const emojiPickerPreviewClassName = "flex h-element-md items-center gap-sm border-t border-border pt-sm text-sm text-text-secondary"

const DEFAULT_LABELS: Required<EmojiPickerLabels> = {
  picker: "Emoji",
  search: "Search emoji",
  searchPlaceholder: "Search",
  categories: "Emoji categories",
  frequent: "Frequently used",
  results: "Results",
  empty: "No emoji found",
}

const CATEGORY_ICONS: Record<string, IconComponent> = {
  frequent: IconClock,
  smileys: IconSmile,
  people: IconRaisedHand,
  animals: IconPaw,
  food: IconApple,
  activities: IconSoccer,
  travel: IconPlane,
  objects: IconLightbulb,
  symbols: IconHeart,
}

const normalize = (text: string) => text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim()

function matches(emoji: Emoji, query: string) {
  const words = [emoji.name, ...(emoji.keywords ?? [])].map(normalize)
  return query.split(/\s+/).every((part) => words.some((word) => word.split(" ").some((w) => w.startsWith(part))))
}

export type EmojiPickerProps = Omit<React.ComponentPropsWithoutRef<"div">, "onSelect"> & {
  /** Called with the emoji the user picks: "👍". */
  onEmojiSelect?: (emoji: string) => void
  /** Emoji the user picks most, shown first: ["👍", "❤️"]. Keep the list yourself, such as in local storage. */
  frequent?: readonly string[]
  /** The categories to show. Default: the built-in set of 536 emoji in eight categories. Pass your own for names in another language. */
  categories?: readonly EmojiCategory[]
  /** Emoji per row. */
  columns?: number
  /** Shows the emoji under the pointer or the focus, with its name, under the grid. */
  showPreview?: boolean
  /** Focuses the search field on mount, such as when the picker opens in a Popover. */
  autoFocus?: boolean
  labels?: EmojiPickerLabels
}

type Section = { id: string; label: string; emojis: Emoji[] }

function EmojiPicker({
  onEmojiSelect,
  frequent,
  categories = EMOJI_CATEGORIES,
  columns = 8,
  showPreview = true,
  autoFocus = false,
  labels,
  className,
  ...props
}: EmojiPickerProps) {
  const words = { ...DEFAULT_LABELS, ...labels }
  const baseId = React.useId()
  const [query, setQuery] = React.useState("")
  const [active, setActive] = React.useState(0)
  const [preview, setPreview] = React.useState<Emoji | null>(null)
  const [currentCategory, setCurrentCategory] = React.useState<string | null>(null)
  const viewportRef = React.useRef<HTMLDivElement>(null)
  const searchRef = React.useRef<HTMLInputElement>(null)
  const itemRefs = React.useRef<(HTMLButtonElement | null)[]>([])
  const sectionRefs = React.useRef(new Map<string, HTMLElement>())

  const byChar = React.useMemo(() => {
    const map = new Map<string, Emoji>()
    for (const category of categories) for (const emoji of category.emojis) map.set(emoji.emoji, emoji)
    return map
  }, [categories])

  const sections = React.useMemo<Section[]>(() => {
    const q = normalize(query)
    if (q) {
      const found = categories.flatMap((category) => category.emojis.filter((emoji) => matches(emoji, q)))
      return [{ id: "results", label: words.results, emojis: found }]
    }
    const recent = (frequent ?? []).map((char) => byChar.get(char) ?? { emoji: char, name: char })
    return [
      ...(recent.length ? [{ id: "frequent", label: words.frequent, emojis: recent }] : []),
      ...categories.map((category) => ({ id: category.id, label: category.label, emojis: category.emojis })),
    ]
  }, [query, categories, frequent, byChar, words.results, words.frequent])

  const flat = React.useMemo(() => sections.flatMap((section) => section.emojis), [sections])
  const activeIndex = Math.min(active, Math.max(flat.length - 1, 0))
  const shownCategory = currentCategory ?? sections[0]?.id

  React.useEffect(() => {
    if (autoFocus) searchRef.current?.focus({ preventScroll: true })
  }, [autoFocus])

  const itemAt = (index: number) => itemRefs.current[index]

  const focusItem = (index: number) => {
    const next = Math.max(0, Math.min(flat.length - 1, index))
    setActive(next)
    const item = itemAt(next)
    item?.focus()
    item?.scrollIntoView?.({ block: "nearest" })
  }

  // The position of an emoji within its own section, so up and down keep the column inside a section.
  const place = (index: number) => {
    let start = 0
    for (const section of sections) {
      if (index < start + section.emojis.length) return { start, length: section.emojis.length, offset: index - start }
      start += section.emojis.length
    }
    return { start: 0, length: 0, offset: 0 }
  }

  const onGridKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement
    if (target.dataset.index === undefined) return
    const index = Number(target.dataset.index)
    const { start, length, offset } = place(index)
    const column = offset % columns
    let next: number | null = null
    switch (event.key) {
      case "ArrowRight":
        next = index + 1
        break
      case "ArrowLeft":
        next = index - 1
        break
      case "ArrowDown": {
        if (offset + columns < length) next = index + columns
        else if (Math.floor(offset / columns) < Math.floor((length - 1) / columns)) next = start + length - 1
        else next = Math.min(start + length + column, flat.length - 1)
        break
      }
      case "ArrowUp": {
        if (offset >= columns) next = index - columns
        else if (start === 0) {
          event.preventDefault()
          searchRef.current?.focus()
          return
        } else {
          const previous = place(start - 1)
          const lastRow = Math.floor((previous.length - 1) / columns) * columns
          next = previous.start + Math.min(lastRow + column, previous.length - 1)
        }
        break
      }
      case "Home":
        next = 0
        break
      case "End":
        next = flat.length - 1
        break
      default:
        return
    }
    event.preventDefault()
    if (next !== null && next >= 0 && next < flat.length) focusItem(next)
  }

  const onSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && flat.length > 0) {
      event.preventDefault()
      focusItem(0)
    } else if (event.key === "Enter" && query && flat.length > 0) {
      event.preventDefault()
      onEmojiSelect?.(flat[0].emoji)
    }
  }

  // The category button of the section at the top of the scroll area shows as current.
  const onScroll = () => {
    const viewport = viewportRef.current
    if (!viewport || query) return
    const top = viewport.getBoundingClientRect().top
    let current = sections[0]?.id ?? null
    for (const [id, element] of sectionRefs.current) {
      if (element.getBoundingClientRect().top - top <= 8) current = id
    }
    setCurrentCategory(current)
  }

  const goToCategory = (id: string) => {
    setQuery("")
    setCurrentCategory(id)
    // After the search clears, the sections are back; scroll on the next frame.
    requestAnimationFrame(() => {
      const section = sectionRefs.current.get(id)
      if (section && viewportRef.current) viewportRef.current.scrollTop = section.offsetTop - viewportRef.current.offsetTop
    })
  }

  let index = -1
  return (
    <div
      data-slot="emoji-picker"
      role="group"
      aria-label={words.picker}
      className={cn(emojiPickerRootClassName, className)}
      {...props}
    >
      <Input
        ref={searchRef}
        size="sm"
        type="search"
        aria-label={words.search}
        placeholder={words.searchPlaceholder}
        value={query}
        leadingIcon={<IconSearch size={16} aria-hidden="true" />}
        onChange={(event) => {
          setQuery(event.target.value)
          setActive(0)
          if (viewportRef.current) viewportRef.current.scrollTop = 0
        }}
        onKeyDown={onSearchKeyDown}
      />
      {!query && (
        <div data-slot="emoji-picker-nav" role="group" aria-label={words.categories} className={emojiPickerNavClassName}>
          {sections.map((section) => {
            const Icon = CATEGORY_ICONS[section.id] ?? IconSmile
            const current = section.id === shownCategory
            return (
              <button
                key={section.id}
                type="button"
                data-slot="emoji-picker-category"
                data-current={current || undefined}
                aria-label={section.label}
                aria-current={current || undefined}
                className={emojiPickerCategoryClassName}
                onClick={() => goToCategory(section.id)}
              >
                <Icon size={16} aria-hidden="true" />
              </button>
            )
          })}
        </div>
      )}
      <div ref={viewportRef} data-slot="emoji-picker-viewport" className={emojiPickerViewportClassName} onScroll={onScroll} onKeyDown={onGridKeyDown}>
        {flat.length === 0 ? (
          <p data-slot="emoji-picker-empty" role="status" className={emojiPickerEmptyClassName}>
            {words.empty}
          </p>
        ) : (
          sections.map((section) =>
            section.emojis.length === 0 ? null : (
              <section
                key={section.id}
                ref={(element) => {
                  if (element) sectionRefs.current.set(section.id, element)
                  else sectionRefs.current.delete(section.id)
                }}
                data-slot="emoji-picker-section"
                data-section={section.id}
                aria-labelledby={`${baseId}_${section.id}`} className={emojiPickerSectionClassName}>
                <h3 id={`${baseId}_${section.id}`} data-slot="emoji-picker-heading" className={emojiPickerHeadingClassName}>
                  {section.label}
                </h3>
                <div
                  data-slot="emoji-picker-grid"
                  className={emojiPickerGridClassName}
                  style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
                >
                  {section.emojis.map((emoji) => {
                    index += 1
                    const at = index
                    return (
                      <button
                        key={section.id + emoji.emoji}
                        type="button"
                        data-slot="emoji-picker-item"
                        data-index={at}
                        ref={(element) => {
                          itemRefs.current[at] = element
                        }}
                        aria-label={emoji.name}
                        tabIndex={at === activeIndex ? 0 : -1}
                        className={emojiPickerItemClassName}
                        onClick={() => onEmojiSelect?.(emoji.emoji)}
                        onFocus={() => {
                          setActive(at)
                          setPreview(emoji)
                        }}
                        onPointerEnter={() => setPreview(emoji)}
                      >
                        {emoji.emoji}
                      </button>
                    )
                  })}
                </div>
              </section>
            )
          )
        )}
      </div>
      {showPreview && (
        // Drawn only: every emoji button already says its name.
        <div data-slot="emoji-picker-preview" aria-hidden="true" className={emojiPickerPreviewClassName}>
          {preview ? (
            <>
              <span className="text-xl leading-none">{preview.emoji}</span>
              <span className="truncate">{preview.name}</span>
            </>
          ) : null}
        </div>
      )}
    </div>
  )
}

export { EmojiPicker }
