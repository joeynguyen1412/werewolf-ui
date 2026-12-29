import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, booleanAttribute, computed, inject, input, numberAttribute, output, signal } from "@angular/core"
import IconApple from "@tabler/icons-angular/icons/IconApple"
import IconBallFootball from "@tabler/icons-angular/icons/IconBallFootball"
import IconBulb from "@tabler/icons-angular/icons/IconBulb"
import IconClock from "@tabler/icons-angular/icons/IconClock"
import IconHandStop from "@tabler/icons-angular/icons/IconHandStop"
import IconHeart from "@tabler/icons-angular/icons/IconHeart"
import IconMoodSmile from "@tabler/icons-angular/icons/IconMoodSmile"
import IconPaw from "@tabler/icons-angular/icons/IconPaw"
import IconPlane from "@tabler/icons-angular/icons/IconPlane"
import IconSearch from "@tabler/icons-angular/icons/IconSearch"

import { Icon, type IconData } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { Input } from "@/registry/werewolf/angular/ui/input"
import { EMOJI_CATEGORIES, type Emoji, type EmojiCategory } from "@/registry/werewolf/lib/emoji-data"
import { cn } from "@/registry/werewolf/lib/utils"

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
  "data-current:bg-accent-muted data-current:text-icon-accent",
)

export const emojiPickerViewportClassName = "h-64 overflow-y-auto overscroll-contain rounded-container outline-hidden"

export const emojiPickerSectionClassName = "flex flex-col gap-xs pb-sm"

export const emojiPickerHeadingClassName = "text-xs font-medium text-text-secondary"

export const emojiPickerGridClassName = "grid"

// One emoji: the size of an md control, the glyph at the xl text size.
export const emojiPickerItemClassName = cn(
  "inline-flex size-element-md items-center justify-center rounded-element text-xl leading-none select-none",
  "transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring",
)

export const emojiPickerEmptyClassName = "flex h-full items-center justify-center text-sm text-text-secondary"

export const emojiPickerPreviewClassName = "flex h-element-md items-center gap-sm border-t border-border pt-sm text-sm text-text-secondary"

export const defaultEmojiPickerLabels: Required<EmojiPickerLabels> = {
  picker: "Emoji",
  search: "Search emoji",
  searchPlaceholder: "Search",
  categories: "Emoji categories",
  frequent: "Frequently used",
  results: "Results",
  empty: "No emoji found",
}

// What a search is matched on: no letter case and no Latin accents, and đ as d. Marks of other scripts still count.
export const normalizeEmojiQuery = (text: string) => text.toLowerCase().normalize("NFD").replace(/(\p{sc=Latn})[\u0300-\u036f]+/gu, "$1").replace(/đ/g, "d").normalize().trim()

export function emojiMatches(emoji: Emoji, query: string) {
  const words = [emoji.name, ...(emoji.keywords ?? [])].map(normalizeEmojiQuery)
  return query.split(/\s+/).every((part) => words.some((word) => word.split(" ").some((w) => w.startsWith(part))))
}

/** The emoji an arrow, Home or End key moves to in a grid of `columns`, or null for any other key. Stops at the edges. */
export function moveEmojiGridIndex(current: number, count: number, columns: number, key: string): number | null {
  if (count <= 0 || columns <= 0) return null
  if (key === "Home") return 0
  if (key === "End") return count - 1
  if (key === "ArrowRight") return Math.min(current + 1, count - 1)
  if (key === "ArrowLeft") return Math.max(current - 1, 0)
  const lastRowStart = Math.floor((count - 1) / columns) * columns
  if (key === "ArrowDown") return current + columns < count ? current + columns : current < lastRowStart ? count - 1 : current
  if (key === "ArrowUp") return current - columns >= 0 ? current - columns : current
  return null
}

const CATEGORY_ICONS: Record<string, IconData> = {
  frequent: IconClock,
  smileys: IconMoodSmile,
  people: IconHandStop,
  animals: IconPaw,
  food: IconApple,
  activities: IconBallFootball,
  travel: IconPlane,
  objects: IconBulb,
  symbols: IconHeart,
}

/** Emoji to pick from, by category and by search: `<ww-emoji-picker (emojiSelect)="insert($event)" />`. */
@Component({
  selector: "ww-emoji-picker",
  imports: [Icon, Input, Rest],
  template: `
    <div data-slot="emoji-picker" [wwRest]="rest" role="group" [attr.aria-label]="words().picker" [class]="classes()">
      <ww-input size="sm" type="search" [aria-label]="words().search" [placeholder]="words().searchPlaceholder" [value]="query()" (valueChange)="find($event)" (keydown)="searchKeydown($event)">
        <ng-template #leadingIcon><svg [wwIcon]="IconSearch" size="16" aria-hidden="true"></svg></ng-template>
      </ww-input>
      @if (!query()) {
        <div data-slot="emoji-picker-nav" role="group" [attr.aria-label]="words().categories" [class]="navClasses">
          @for (section of sections(); track section.id) {
            <button type="button" data-slot="emoji-picker-category" [attr.data-current]="section.id === shownCategory() || null" [attr.aria-label]="section.label" [attr.aria-current]="section.id === shownCategory() || null" [class]="categoryClasses" (click)="goToCategory(section.id)">
              <svg [wwIcon]="iconOf(section.id)" size="16" aria-hidden="true"></svg>
            </button>
          }
        </div>
      }
      <div data-slot="emoji-picker-viewport" [class]="viewportClasses" (scroll)="scrolled()" (keydown)="gridKeydown($event)">
        @if (flat().length === 0) {
          <p data-slot="emoji-picker-empty" role="status" [class]="emptyClasses">{{ words().empty }}</p>
        } @else {
          @for (section of sections(); track section.id; let s = $index) {
            @if (section.emojis.length > 0) {
              <section data-slot="emoji-picker-section" [attr.data-section]="section.id" [attr.aria-labelledby]="baseId + '_' + section.id" [class]="sectionClasses">
                <h3 [id]="baseId + '_' + section.id" data-slot="emoji-picker-heading" [class]="headingClasses">{{ section.label }}</h3>
                <div data-slot="emoji-picker-grid" [class]="gridClasses" [style.grid-template-columns]="'repeat(' + columns() + ', minmax(0, 1fr))'">
                  @for (emoji of section.emojis; track emoji.emoji; let e = $index) {
                    @let index = offsets()[s] + e;
                    <button type="button" data-slot="emoji-picker-item" [attr.data-index]="index" [attr.aria-label]="emoji.name" [attr.tabindex]="index === activeIndex() ? 0 : -1" [class]="itemClasses" (click)="emojiSelect.emit(emoji.emoji)" (focus)="active.set(index); preview.set(emoji)" (pointerenter)="preview.set(emoji)">{{ emoji.emoji }}</button>
                  }
                </div>
              </section>
            }
          }
        }
      </div>
      <!-- Drawn only: every emoji button already says its name. -->
      @if (showPreview()) {
        <div data-slot="emoji-picker-preview" aria-hidden="true" [class]="previewClasses">
          @if (preview(); as emoji) {<span class="text-xl leading-none">{{ emoji.emoji }}</span><span class="truncate">{{ emoji.name }}</span>}
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmojiPicker extends Part {
  /** Emoji the user picks most, shown first: ["👍", "❤️"]. Keep the list yourself, such as in local storage. */
  readonly frequent = input<readonly string[]>()
  /** The categories to show. Default: the built-in set of 536 emoji in eight categories. Pass your own for names in another language. */
  readonly categories = input<readonly EmojiCategory[]>(EMOJI_CATEGORIES)
  /** Emoji per row. */
  readonly columns = input(8, { transform: numberAttribute })
  /** Shows the emoji under the pointer or the focus, with its name, under the grid. */
  readonly showPreview = input(true, { transform: booleanAttribute })
  /** Focuses the search field on mount, such as when the picker opens in a Popover. */
  readonly autofocus = input(false, { transform: booleanAttribute })
  readonly labels = input<EmojiPickerLabels>()
  /** An emoji was picked: insert it, or react with it. */
  readonly emojiSelect = output<string>()

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  protected readonly baseId = useId("emoji-picker")
  protected readonly query = signal("")
  protected readonly active = signal(0)
  protected readonly preview = signal<Emoji | null>(null)
  private readonly currentCategory = signal<string | null>(null)
  protected readonly words = computed(() => ({ ...defaultEmojiPickerLabels, ...this.labels() }))
  private readonly byChar = computed(() => new Map(this.categories().flatMap((category) => category.emojis.map((emoji) => [emoji.emoji, emoji] as const))))
  protected readonly sections = computed(() => {
    const query = normalizeEmojiQuery(this.query())
    const categories = this.categories()
    if (query) return [{ id: "results", label: this.words().results, emojis: categories.flatMap((category) => category.emojis.filter((emoji) => emojiMatches(emoji, query))) }]
    const recent = (this.frequent() ?? []).map((char) => this.byChar().get(char) ?? { emoji: char, name: char })
    return [...(recent.length ? [{ id: "frequent", label: this.words().frequent, emojis: recent }] : []), ...categories]
  })
  protected readonly flat = computed(() => this.sections().flatMap((section) => section.emojis))
  protected readonly activeIndex = computed(() => Math.min(this.active(), Math.max(this.flat().length - 1, 0)))
  protected readonly shownCategory = computed(() => this.currentCategory() ?? this.sections()[0]?.id)
  // Each emoji's place in the whole grid, section by section.
  protected readonly offsets = computed(() => {
    let start = 0
    return this.sections().map((section) => {
      const at = start
      start += section.emojis.length
      return at
    })
  })
  protected readonly classes = computed(() => cn(emojiPickerRootClassName, this.class()))
  protected readonly navClasses = emojiPickerNavClassName
  protected readonly categoryClasses = emojiPickerCategoryClassName
  protected readonly viewportClasses = emojiPickerViewportClassName
  protected readonly sectionClasses = emojiPickerSectionClassName
  protected readonly headingClasses = emojiPickerHeadingClassName
  protected readonly gridClasses = emojiPickerGridClassName
  protected readonly itemClasses = emojiPickerItemClassName
  protected readonly emptyClasses = emojiPickerEmptyClassName
  protected readonly previewClasses = emojiPickerPreviewClassName
  protected readonly IconSearch = IconSearch

  constructor() {
    super()
    afterNextRender(() => {
      if (this.autofocus()) this.search()?.focus({ preventScroll: true })
    })
  }

  protected iconOf(section: string): IconData {
    return CATEGORY_ICONS[section] ?? IconMoodSmile
  }

  private search() {
    return this.host.querySelector<HTMLInputElement>('input[type="search"]')
  }
  private viewport() {
    return this.host.querySelector<HTMLElement>('[data-slot="emoji-picker-viewport"]')
  }
  private sectionAt(id: string) {
    return [...this.host.querySelectorAll<HTMLElement>('[data-slot="emoji-picker-section"]')].find((section) => section.dataset["section"] === id) ?? null
  }

  private focusItem(index: number) {
    const item = this.host.querySelector<HTMLElement>(`[data-slot="emoji-picker-item"][data-index="${index}"]`)
    item?.focus()
    item?.scrollIntoView?.({ block: "nearest" })
  }

  // The position of an emoji within its own section, so up and down keep the column inside a section.
  private place(index: number) {
    let start = 0
    for (const section of this.sections()) {
      if (index < start + section.emojis.length) return { start, length: section.emojis.length, offset: index - start }
      start += section.emojis.length
    }
    return { start: 0, length: 0, offset: 0 }
  }

  protected gridKeydown(event: KeyboardEvent) {
    const at = (event.target as HTMLElement).dataset["index"]
    if (at === undefined) return
    const index = Number(at)
    const columns = this.columns()
    const count = this.flat().length
    const { start, length, offset } = this.place(index)
    const column = offset % columns
    let next: number | null
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const within = moveEmojiGridIndex(offset, length, columns, event.key)
      if (within !== null && within !== offset) next = start + within
      else if (event.key === "ArrowDown") next = Math.min(start + length + column, count - 1)
      else if (start === 0) {
        event.preventDefault()
        this.search()?.focus()
        return
      } else {
        const previous = this.place(start - 1)
        const lastRow = Math.floor((previous.length - 1) / columns) * columns
        next = previous.start + Math.min(lastRow + column, previous.length - 1)
      }
    } else next = moveEmojiGridIndex(index, count, columns, event.key)
    if (next === null) return
    event.preventDefault()
    if (next >= 0 && next < count) this.focusItem(next)
  }

  protected searchKeydown(event: KeyboardEvent) {
    if (event.isComposing || event.keyCode === 229) return
    const [first] = this.flat()
    if (!first) return
    if (event.key === "ArrowDown") {
      event.preventDefault()
      this.focusItem(0)
    } else if (event.key === "Enter" && this.query()) {
      event.preventDefault()
      this.emojiSelect.emit(first.emoji)
    }
  }

  protected find(query: string) {
    this.query.set(query)
    this.active.set(0)
    const viewport = this.viewport()
    if (viewport) viewport.scrollTop = 0
  }

  // The category button of the section at the top of the scroll area shows as current.
  protected scrolled() {
    const viewport = this.viewport()
    if (!viewport || this.query()) return
    const { top } = viewport.getBoundingClientRect()
    let current = this.sections()[0]?.id ?? null
    for (const { id } of this.sections()) {
      const section = this.sectionAt(id)
      if (section && section.getBoundingClientRect().top - top <= 8) current = id
    }
    this.currentCategory.set(current)
  }

  protected goToCategory(id: string) {
    this.query.set("")
    this.currentCategory.set(id)
    const section = this.sectionAt(id)
    const viewport = this.viewport()
    if (section && viewport) viewport.scrollTop = section.offsetTop - viewport.offsetTop
  }
}
