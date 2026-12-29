<script lang="ts">
  import { onMount, tick } from "svelte"
  import IconApple from "@tabler/icons-svelte-runes/icons/apple"
  import IconBallFootball from "@tabler/icons-svelte-runes/icons/ball-football"
  import IconBulb from "@tabler/icons-svelte-runes/icons/bulb"
  import IconClock from "@tabler/icons-svelte-runes/icons/clock"
  import IconHandStop from "@tabler/icons-svelte-runes/icons/hand-stop"
  import IconHeart from "@tabler/icons-svelte-runes/icons/heart"
  import IconMoodSmile from "@tabler/icons-svelte-runes/icons/mood-smile"
  import IconPaw from "@tabler/icons-svelte-runes/icons/paw"
  import IconPlane from "@tabler/icons-svelte-runes/icons/plane"
  import IconSearch from "@tabler/icons-svelte-runes/icons/search"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { EMOJI_CATEGORIES, type Emoji } from "@/registry/werewolf/lib/emoji-data"
  import { Input } from "@/registry/werewolf/svelte/ui/input"
  import {
    defaultEmojiPickerLabels,
    emojiMatches,
    emojiPickerCategoryClassName,
    emojiPickerEmptyClassName,
    emojiPickerGridClassName,
    emojiPickerHeadingClassName,
    emojiPickerItemClassName,
    emojiPickerNavClassName,
    emojiPickerPreviewClassName,
    emojiPickerRootClassName,
    emojiPickerSectionClassName,
    emojiPickerViewportClassName,
    moveEmojiGridIndex,
    normalizeEmojiQuery,
    type EmojiPickerProps,
  } from "."

  let { onEmojiSelect, frequent, categories = EMOJI_CATEGORIES, columns = 8, showPreview = true, autofocus = false, labels, class: className, ...rest }: EmojiPickerProps = $props()

  const CATEGORY_ICONS = {
    frequent: IconClock,
    smileys: IconMoodSmile,
    people: IconHandStop,
    animals: IconPaw,
    food: IconApple,
    activities: IconBallFootball,
    travel: IconPlane,
    objects: IconBulb,
    symbols: IconHeart,
  } as Record<string, typeof IconMoodSmile>

  const words = $derived({ ...defaultEmojiPickerLabels, ...labels })
  const baseId = $props.id()
  let query = $state("")
  let active = $state(0)
  let preview = $state<Emoji | null>(null)
  let currentCategory = $state<string | null>(null)
  let viewport = $state<HTMLDivElement | null>(null)
  let root = $state<HTMLDivElement | null>(null)

  const byChar = $derived.by(() => {
    const map = new Map<string, Emoji>()
    for (const category of categories) for (const emoji of category.emojis) map.set(emoji.emoji, emoji)
    return map
  })
  const sections = $derived.by(() => {
    const q = normalizeEmojiQuery(query)
    if (q) return [{ id: "results", label: words.results, emojis: categories.flatMap((category) => category.emojis.filter((emoji) => emojiMatches(emoji, q))) }]
    const recent = (frequent ?? []).map((char) => byChar.get(char) ?? { emoji: char, name: char })
    return [...(recent.length ? [{ id: "frequent", label: words.frequent, emojis: recent }] : []), ...categories.map((category) => ({ id: category.id, label: category.label, emojis: category.emojis }))]
  })
  const navItems = $derived(sections.map((section) => ({ ...section, Icon: CATEGORY_ICONS[section.id] ?? IconMoodSmile })))
  const flat = $derived(sections.flatMap((section) => section.emojis))
  const activeIndex = $derived(Math.min(active, Math.max(flat.length - 1, 0)))
  const shownCategory = $derived(currentCategory ?? sections[0]?.id)
  // Each emoji's place in the whole grid, section by section.
  const offsets = $derived.by(() => {
    let start = 0
    return sections.map((section) => {
      const at = start
      start += section.emojis.length
      return at
    })
  })

  const search = () => root?.querySelector<HTMLInputElement>('input[type="search"]') ?? null
  const itemAt = (index: number) =>
    [...(root?.querySelectorAll<HTMLButtonElement>('[data-slot="emoji-picker-item"]') ?? [])].find((item) => item.dataset.index === String(index)) ?? null
  const sectionAt = (id: string) => [...(root?.querySelectorAll<HTMLElement>('[data-slot="emoji-picker-section"]') ?? [])].find((section) => section.dataset.section === id) ?? null

  onMount(() => {
    if (autofocus) search()?.focus({ preventScroll: true })
  })

  async function focusItem(index: number) {
    const next = Math.max(0, Math.min(flat.length - 1, index))
    active = next
    await tick()
    const item = itemAt(next)
    item?.focus()
    item?.scrollIntoView?.({ block: "nearest" })
  }

  // The position of an emoji within its own section, so up and down keep the column inside a section.
  function place(index: number) {
    let start = 0
    for (const section of sections) {
      if (index < start + section.emojis.length) return { start, length: section.emojis.length, offset: index - start }
      start += section.emojis.length
    }
    return { start: 0, length: 0, offset: 0 }
  }

  function onGridKeydown(event: KeyboardEvent) {
    const target = event.target as HTMLElement
    if (target.dataset.index === undefined) return
    const index = Number(target.dataset.index)
    const { start, length, offset } = place(index)
    const column = offset % columns
    let next: number | null
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const within = moveEmojiGridIndex(offset, length, columns, event.key)
      if (within !== null && within !== offset) next = start + within
      else if (event.key === "ArrowDown") next = Math.min(start + length + column, flat.length - 1)
      else if (start === 0) {
        event.preventDefault()
        search()?.focus()
        return
      } else {
        const previous = place(start - 1)
        const lastRow = Math.floor((previous.length - 1) / columns) * columns
        next = previous.start + Math.min(lastRow + column, previous.length - 1)
      }
    } else next = moveEmojiGridIndex(index, flat.length, columns, event.key)
    if (next === null) return
    event.preventDefault()
    if (next >= 0 && next < flat.length) focusItem(next)
  }

  function onSearchKeydown(event: KeyboardEvent) {
    if (event.isComposing || event.keyCode === 229) return
    if (event.key === "ArrowDown" && flat.length > 0) {
      event.preventDefault()
      focusItem(0)
    } else if (event.key === "Enter" && query && flat.length > 0) {
      event.preventDefault()
      onEmojiSelect?.(flat[0].emoji)
    }
  }

  function onQuery(next: string) {
    query = next
    active = 0
    if (viewport) viewport.scrollTop = 0
  }

  // The category button of the section at the top of the scroll area shows as current.
  function onScroll() {
    if (!viewport || query) return
    const top = viewport.getBoundingClientRect().top
    let current = sections[0]?.id ?? null
    for (const section of sections) {
      const element = sectionAt(section.id)
      if (element && element.getBoundingClientRect().top - top <= 8) current = section.id
    }
    currentCategory = current
  }

  function goToCategory(id: string) {
    query = ""
    currentCategory = id
    // After the search clears, the sections are back; scroll on the next frame.
    requestAnimationFrame(() => {
      const section = sectionAt(id)
      if (section && viewport) viewport.scrollTop = section.offsetTop - viewport.offsetTop
    })
  }
</script>

<div bind:this={root} data-slot="emoji-picker" {...rest} role="group" aria-label={words.picker} class={cn(emojiPickerRootClassName, className)}>
  <Input size="sm" type="search" aria-label={words.search} placeholder={words.searchPlaceholder} value={query} onValueChange={onQuery} onkeydown={onSearchKeydown}>
    {#snippet leadingIcon()}<IconSearch size={16} aria-hidden="true" />{/snippet}
  </Input>
  {#if !query}
    <div data-slot="emoji-picker-nav" role="group" aria-label={words.categories} class={emojiPickerNavClassName}>
      {#each navItems as section (section.id)}
        <button
          type="button"
          data-slot="emoji-picker-category"
          data-current={section.id === shownCategory || undefined}
          aria-label={section.label}
          aria-current={section.id === shownCategory || undefined}
          class={emojiPickerCategoryClassName}
          onclick={() => goToCategory(section.id)}
        >
          <section.Icon size={16} aria-hidden="true" />
        </button>
      {/each}
    </div>
  {/if}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div bind:this={viewport} data-slot="emoji-picker-viewport" class={emojiPickerViewportClassName} onscroll={onScroll} onkeydown={onGridKeydown}>
    {#if flat.length === 0}
      <p data-slot="emoji-picker-empty" role="status" class={emojiPickerEmptyClassName}>{words.empty}</p>
    {:else}
      {#each sections as section, s (section.id)}
        {#if section.emojis.length > 0}
          <section data-slot="emoji-picker-section" data-section={section.id} aria-labelledby={`${baseId}_${section.id}`} class={emojiPickerSectionClassName}>
            <h3 id={`${baseId}_${section.id}`} data-slot="emoji-picker-heading" class={emojiPickerHeadingClassName}>{section.label}</h3>
            <div data-slot="emoji-picker-grid" class={emojiPickerGridClassName} style:grid-template-columns={`repeat(${columns}, minmax(0, 1fr))`}>
              {#each section.emojis as emoji, e (section.id + emoji.emoji)}
                <button
                  type="button"
                  data-slot="emoji-picker-item"
                  data-index={offsets[s] + e}
                  aria-label={emoji.name}
                  tabindex={offsets[s] + e === activeIndex ? 0 : -1}
                  class={emojiPickerItemClassName}
                  onclick={() => onEmojiSelect?.(emoji.emoji)}
                  onfocus={() => {
                    active = offsets[s] + e
                    preview = emoji
                  }}
                  onpointerenter={() => (preview = emoji)}
                >
                  {emoji.emoji}
                </button>
              {/each}
            </div>
          </section>
        {/if}
      {/each}
    {/if}
  </div>
  <!-- Drawn only: every emoji button already says its name. -->
  {#if showPreview}
    <div data-slot="emoji-picker-preview" aria-hidden="true" class={emojiPickerPreviewClassName}>
      {#if preview}<span class="text-xl leading-none">{preview.emoji}</span><span class="truncate">{preview.name}</span>{/if}
    </div>
  {/if}
</div>
