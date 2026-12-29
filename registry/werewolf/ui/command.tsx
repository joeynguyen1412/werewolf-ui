"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import { cn } from "@/registry/werewolf/lib/utils"
import { setFieldValue, useAgentControl } from "@/registry/werewolf/lib/agent-control"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldFocusClassName,
} from "@/registry/werewolf/lib/field-surface"
import { useListNavigation } from "@/registry/werewolf/lib/behaviors"
import { useVirtualList, type VirtualItem } from "@/registry/werewolf/lib/behaviors-virtual"
import { comboboxEmptyClassName, comboboxItemClassName, comboboxListClassName } from "@/registry/werewolf/ui/combobox"
import { selectLabelClassName, selectSeparatorClassName } from "@/registry/werewolf/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/registry/werewolf/ui/dialog"
import { Kbd } from "@/registry/werewolf/ui/kbd"

const commandClassName = "flex w-full flex-col gap-sm rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xs font-sans text-text-primary"
const commandInputClassName = [
  "h-element-md w-full rounded-element px-md text-input text-text-primary transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
  fieldSurfaceClassName,
  "placeholder:text-text-secondary outline-hidden",
  fieldHoverClassName,
  fieldFocusClassName,
].join(" ")
const commandItemClassName = cn(comboboxItemClassName, "justify-start [&_svg]:shrink-0 [&_svg]:text-icon-primary data-disabled:[&_svg]:text-icon-disabled")
const commandShortcutClassName = "ms-auto shrink-0"
const commandSeparatorClassName = cn(selectSeparatorClassName, "mx-0")
const commandDialogMotionClassName = "transition-none data-[state=closed]:animate-none"
// A long list mounts only its rows in and near view. Each row sits at its offset over a spacer as tall as the list.
const commandVirtualRowClassName = "absolute inset-x-0"
const commandVirtualSeparatorClassName = "py-xs"

/** Above this many matching options the list renders only the rows in and near view (useVirtualList). At or below it, every row renders. */
const COMMAND_VIRTUAL_THRESHOLD = 100
// Estimated row heights in px, replaced by the first measured row of each kind: option, group heading, separator line
// with its spacing. The kinds differ per theme and per use (the site search has taller rows on a phone), and an estimate
// that is off by a few px per row lands a jump to the last option several rows away from it.
const COMMAND_ROW_ESTIMATE = { option: 32, label: 28, separator: 9 }
// The list's tallest size (18rem), used as the viewport before the list is measured, on the server and in tests.
const COMMAND_LIST_VIEWPORT = 288

type CommandItemProps = {
  value: string
  children: React.ReactNode
  textValue?: string
  keywords?: string[]
  leadingIcon?: React.ReactNode
  shortcut?: React.ReactNode
  disabled?: boolean
  onSelect?: (value: string) => void
}
type CommandGroupProps = { heading: string; children: React.ReactNode }
type CommandProps = Omit<React.ComponentProps<"div">, "onSelect"> & {
  label: string
  placeholder?: string
  emptyText?: string
  search?: string
  defaultSearch?: string
  onSearchChange?: (search: string) => void
  loop?: boolean
}
type CommandDialogProps = React.ComponentProps<typeof Dialog> & {
  title: string
  description?: string
}
type Option = CommandItemProps & { text: string }
type Entry =
  | { kind: "item"; option: Option }
  | { kind: "group"; heading: string; options: Option[] }
  | { kind: "separator" }

const CommandDialogContext = React.createContext<(() => void) | null>(null)

function CommandItem(_props: CommandItemProps) { return null }
function CommandGroup(_props: CommandGroupProps) { return null }
function CommandSeparator() { return null }
function CommandShortcut({ className, ...props }: React.ComponentProps<"kbd">) {
  return <Kbd data-slot="command-shortcut" size="sm" className={cn(commandShortcutClassName, className)} {...props} />
}

function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(textOf).join("")
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children)
  return ""
}
function entriesIn(children: React.ReactNode): Entry[] {
  return React.Children.toArray(children).flatMap((child): Entry[] => {
    if (!React.isValidElement(child)) return []
    if (child.type === React.Fragment) return entriesIn((child.props as { children?: React.ReactNode }).children)
    if (child.type === CommandItem) {
      const props = child.props as CommandItemProps
      return [{ kind: "item", option: { ...props, text: props.textValue ?? textOf(props.children) } }]
    }
    if (child.type === CommandGroup) {
      const props = child.props as CommandGroupProps
      const options = optionsIn(entriesIn(props.children))
      return [{ kind: "group", heading: props.heading, options }]
    }
    return child.type === CommandSeparator ? [{ kind: "separator" }] : []
  })
}
function optionsIn(entries: Entry[]): Option[] {
  return entries.flatMap(entry => entry.kind === "item" ? [entry.option] : entry.kind === "group" ? entry.options : [])
}
// What a search is matched on: no letter case and no Latin accents, and đ as d. Marks of other scripts still count.
const fold = (text: string) => text.toLocaleLowerCase().normalize("NFD").replace(/(\p{sc=Latn})[\u0300-\u036f]+/gu, "$1").replace(/đ/g, "d").normalize()
function matches(option: Option, query: string) {
  return [option.text, ...(option.keywords ?? [])].some(text => fold(text).includes(query))
}
function filterEntries(entries: Entry[], search: string): Entry[] {
  const query = fold(search.trim())
  const visible = entries.flatMap((entry): Entry[] => {
    if (entry.kind === "separator") return [entry]
    if (entry.kind === "item") return matches(entry.option, query) ? [entry] : []
    const options = entry.options.filter(option => matches(option, query))
    return options.length ? [{ ...entry, options }] : []
  })
  return visible.filter((entry, index) => {
    if (entry.kind !== "separator") return true
    return index > 0 && visible[index - 1].kind !== "separator" && visible.slice(index + 1).some(next => next.kind !== "separator")
  })
}
function optionId(listId: string, value: string) {
  return `${listId}_${value.split("").map(character => character.charCodeAt(0).toString(16)).join("_")}`
}

// In a virtual list an option says where it sits among all options, since most of them are not in the page.
type VirtualPlace = { row: VirtualItem; posinset: number; setsize: number; measure: (element: Element | null) => void }

function CommandOption({ option, id, active, onHighlight, onActivate, place }: {
  option: Option
  id: string
  active: boolean
  onHighlight: (value: string) => void
  onActivate: (option: Option) => void
  place?: VirtualPlace
}) {
  return <li
    id={id} role="option" data-slot="command-item" aria-selected={active}
    aria-disabled={option.disabled || undefined} data-disabled={option.disabled ? "" : undefined}
    data-highlighted={active ? "" : undefined} className={cn(commandItemClassName, place && commandVirtualRowClassName)}
    ref={place?.measure} data-index={place?.row.index} style={place && { top: place.row.start }}
    aria-posinset={place?.posinset} aria-setsize={place?.setsize}
    onPointerMove={() => { if (!option.disabled) onHighlight(option.value) }}
    onClick={() => onActivate(option)}
  >
    {option.leadingIcon && <span aria-hidden="true">{option.leadingIcon}</span>}
    <span className="min-w-0 truncate">{option.children}</span>
    {option.shortcut != null && option.shortcut !== false && (
      <span data-slot="command-shortcut-container" className={cn(commandShortcutClassName, "inline-flex items-center")}>
        {typeof option.shortcut === "string" || typeof option.shortcut === "number"
          ? <CommandShortcut>{option.shortcut}</CommandShortcut>
          : option.shortcut}
      </span>
    )}
  </li>
}
function CommandResults({ entries, listId, label, activeValue, onHighlight, onActivate }: {
  entries: Entry[]
  listId: string
  label: string
  activeValue: string | undefined
  onHighlight: (value: string) => void
  onActivate: (option: Option) => void
}) {
  const item = (option: Option) => <CommandOption key={option.value} option={option} id={optionId(listId, option.value)}
    active={option.value === activeValue} onHighlight={onHighlight} onActivate={onActivate} />
  return <ul id={listId} role="listbox" aria-label={label} data-slot="command-list" className={comboboxListClassName} onMouseDown={event => event.preventDefault()}>
    {entries.map((entry, index) => {
      if (entry.kind === "item") return item(entry.option)
      if (entry.kind === "separator") return <li key={`separator${index}`} role="presentation" aria-hidden="true" data-slot="command-separator" className={commandSeparatorClassName} />
      return <li key={`group${index}`} role="presentation">
        <ul role="group" aria-label={entry.heading} data-slot="command-group">
          <li role="presentation" aria-hidden="true" data-slot="command-label" className={selectLabelClassName}>{entry.heading}</li>
          {entry.options.map(item)}
        </ul>
      </li>
    })}
  </ul>
}
// A grouped row knows its group: the entry index, and the row index of the group's heading.
type RowGroup = { entry: number; heading: string; labelRow: number }

type Row =
  | { kind: "option"; key: string; option: Option; posinset: number; group?: RowGroup }
  | { kind: "label"; key: string; group: RowGroup }
  | { kind: "separator"; key: string }

/** The entries as one flat run of rows: a group becomes its heading followed by its options. */
function rowsOf(entries: Entry[]): Row[] {
  let posinset = 0
  const rows: Row[] = []
  const option = (option: Option, group?: RowGroup) =>
    rows.push({ kind: "option", key: `option ${option.value}`, option, posinset: ++posinset, group })
  entries.forEach((entry, index) => {
    if (entry.kind === "item") option(entry.option)
    else if (entry.kind === "separator") rows.push({ kind: "separator", key: `separator ${index}` })
    else {
      const group = { entry: index, heading: entry.heading, labelRow: rows.length }
      rows.push({ kind: "label", key: `label ${index} ${entry.heading}`, group })
      for (const item of entry.options) option(item, group)
    }
  })
  return rows
}

function groupOf(row: Row) {
  return row.kind === "separator" ? undefined : row.group
}

/**
 * The results above COMMAND_VIRTUAL_THRESHOLD options. Only the rows in and near view are in the page, plus the
 * highlighted option wherever it is, so aria-activedescendant always names an element. Options carry aria-posinset and
 * aria-setsize. The mounted options of a group sit in a role="group" named by its heading, and that heading stays
 * mounted with them even when it is scrolled out of view.
 */
function CommandVirtualResults({ entries, listId, label, activeValue, onHighlight, onActivate }: React.ComponentProps<typeof CommandResults>) {
  const listRef = React.useRef<HTMLUListElement>(null)
  const rows = rowsOf(entries)
  const setsize = rows.reduce((total, row) => total + (row.kind === "option" ? 1 : 0), 0)
  const latestRows = React.useRef(rows)
  latestRows.current = rows
  const kindSizes = React.useRef<Partial<Record<Row["kind"], number>>>({})
  const virtual = useVirtualList({
    count: rows.length,
    estimateSize: (index) => kindSizes.current[rows[index].kind] ?? COMMAND_ROW_ESTIMATE[rows[index].kind],
    getScrollElement: () => listRef.current,
    getItemKey: (index) => rows[index].key,
    initialRect: { width: 0, height: COMMAND_LIST_VIEWPORT },
  })
  const { measureElement } = virtual
  // A row with no box yet (not laid out) keeps its estimate.
  const measure = React.useCallback((element: Element | null) => {
    const height = element?.getBoundingClientRect().height ?? 0
    if (!element || height === 0) return
    const row = latestRows.current[Number(element.getAttribute("data-index"))]
    if (row) kindSizes.current[row.kind] ??= height
    measureElement(element)
  }, [measureElement])
  const activeRow = rows.findIndex(row => row.kind === "option" && row.option.value === activeValue)
  const shown = [...virtual.virtualItems]
  const pinned = activeRow === -1 || shown.some(row => row.index === activeRow) ? undefined : virtual.itemAt(activeRow)
  if (pinned) shown.push(pinned)
  shown.sort((a, b) => a.index - b.index)

  const runs: { group?: RowGroup; places: VirtualItem[] }[] = []
  for (const place of shown) {
    const group = groupOf(rows[place.index])
    const last = runs.at(-1)
    if (group && last?.group === group) last.places.push(place)
    else runs.push({ group, places: [place] })
  }

  const option = (place: VirtualItem, row: Extract<Row, { kind: "option" }>) =>
    <CommandOption key={row.key} option={row.option} id={optionId(listId, row.option.value)}
      active={row.option.value === activeValue} onHighlight={onHighlight} onActivate={onActivate}
      place={{ row: place, posinset: row.posinset, setsize, measure }} />
  const heading = (place: VirtualItem, group: RowGroup, id?: string) =>
    <li key={`label ${group.entry}`} id={id} ref={measure} role="presentation" aria-hidden="true" data-index={place.index} style={{ top: place.start }}
      data-slot="command-label" className={cn(selectLabelClassName, commandVirtualRowClassName)}>{group.heading}</li>

  return <ul ref={listRef} id={listId} role="listbox" aria-label={label} data-slot="command-list" data-virtual=""
    className={cn(comboboxListClassName, "relative")} onMouseDown={event => event.preventDefault()}>
    <li role="presentation" aria-hidden="true" data-slot="command-spacer" style={{ height: virtual.totalSize }} />
    {runs.map(({ group, places }) => {
      if (!group) return places.map(place => {
        const row = rows[place.index]
        if (row.kind === "option") return option(place, row)
        return <li key={row.key} ref={measure} role="presentation" aria-hidden="true" data-index={place.index} style={{ top: place.start }}
          className={cn(commandVirtualRowClassName, commandVirtualSeparatorClassName)}>
          <div data-slot="command-separator" className={commandSeparatorClassName} />
        </li>
      })
      const options = places.flatMap(place => {
        const row = rows[place.index]
        return row.kind === "option" ? [option(place, row)] : []
      })
      const labelPlace = places.find(place => place.index === group.labelRow) ?? virtual.itemAt(group.labelRow)
      if (!options.length) return labelPlace && heading(labelPlace, group)
      const headingId = labelPlace && `${listId}_group_${group.entry}`
      return <li key={`group ${group.entry}`} role="presentation">
        <ul role="group" aria-labelledby={headingId} aria-label={headingId ? undefined : group.heading} data-slot="command-group">
          {labelPlace && heading(labelPlace, group, headingId)}
          {options}
        </ul>
      </li>
    })}
  </ul>
}

function useCommandState({ children, search, defaultSearch = "", onSearchChange }: CommandProps) {
  const [internalSearch, setInternalSearch] = React.useState(defaultSearch)
  const [highlighted, setHighlighted] = React.useState<string>()
  const query = search ?? internalSearch
  const [prevQuery, setPrevQuery] = React.useState(query)
  if (prevQuery !== query) {
    setPrevQuery(query)
    setHighlighted(undefined)
  }
  const entries = filterEntries(entriesIn(children), query)
  const options = optionsIn(entries)
  const enabled = options.filter(option => !option.disabled)
  const activeValue = enabled.some(option => option.value === highlighted) ? highlighted : enabled[0]?.value
  const changeSearch = (value: string) => {
    if (search === undefined) setInternalSearch(value)
    onSearchChange?.(value)
  }
  return { query, entries, options, enabled, activeValue, changeSearch, setHighlighted }
}
function Command({ className, label, placeholder = "Search actions…", emptyText = "No results found.", ...props }: CommandProps) {
  const { children, search, defaultSearch, onSearchChange, loop = true, ...native } = props
  const state = useCommandState({ label, children, search, defaultSearch, onSearchChange })
  const closeDialog = React.useContext(CommandDialogContext)
  const listId = React.useId()
  const navigation = useListNavigation({
    items: state.enabled,
    highlighted: state.activeValue,
    onHighlight: state.setHighlighted,
    loop,
    getId: (value) => optionId(listId, value),
  })
  const inputRef = React.useRef<HTMLInputElement>(null)
  const composing = React.useRef(false)
  const activeId = state.activeValue === undefined ? undefined : optionId(listId, state.activeValue)
  React.useEffect(() => {
    const input = inputRef.current
    if (input && input.ownerDocument.activeElement === input && activeId) input.ownerDocument.getElementById(activeId)?.scrollIntoView?.({ block: "nearest" })
  }, [activeId])
  const activate = (option: Option) => {
    if (option.disabled || composing.current) return
    option.onSelect?.(option.value)
    closeDialog?.()
  }
  // The snapshot lists the options a person sees for the current search; select takes any option, as Enter on a
  // search for it would.
  useAgentControl({
    kind: "command",
    element: () => inputRef.current,
    state: () => ({
      search: state.query,
      options: state.options.map(option => ({ value: option.value, label: option.text, disabled: Boolean(option.disabled) })),
    }),
    actions: {
      search: ({ value }) => {
        if (inputRef.current) setFieldValue(inputRef.current, String(value ?? ""))
      },
      select: ({ value }) => {
        const option = optionsIn(entriesIn(children)).find(item => item.value === String(value))
        if (!option) throw new Error(`No option ${String(value)}.`)
        if (option.disabled) throw new Error(`${String(value)} is disabled.`)
        flushSync(() => activate(option))
      },
    },
  })
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    native.onKeyDown?.(event)
    if (!(event.target instanceof HTMLInputElement) || event.target !== event.currentTarget.querySelector("input")) return
    if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229 || event.defaultPrevented) return
    if (navigation.onKeyDown(event)) return
    if (event.key === "Enter") {
      event.preventDefault()
      const option = state.enabled.find(item => item.value === state.activeValue)
      if (option) activate(option)
    }
  }
  return <div data-slot="command" className={cn(commandClassName, className)} {...native} onKeyDown={onKeyDown}>
    <input ref={inputRef} data-slot="command-input" role="combobox" aria-label={label} aria-expanded="true" aria-controls={listId}
      aria-autocomplete="list" aria-activedescendant={activeId} autoComplete="off" placeholder={placeholder}
      onCompositionStart={() => { composing.current = true }} onCompositionEnd={() => { composing.current = false }}
      className={commandInputClassName} value={state.query} onChange={event => state.changeSearch(event.target.value)} />
    {state.options.length > COMMAND_VIRTUAL_THRESHOLD
      ? <CommandVirtualResults entries={state.entries} listId={listId} label={label} activeValue={state.activeValue} onHighlight={state.setHighlighted} onActivate={activate} />
      : <CommandResults entries={state.entries} listId={listId} label={label} activeValue={state.activeValue} onHighlight={state.setHighlighted} onActivate={activate} />}
    {state.options.length === 0 && <p data-slot="command-empty" role="status" className={comboboxEmptyClassName}>{emptyText}</p>}
  </div>
}
function CommandDialog({ title, description, children, open, defaultOpen = false, onOpenChange, ...props }: CommandDialogProps) {
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen)
  const isOpen = open ?? internalOpen
  const returnFocus = React.useRef<HTMLElement | null>(null)
  const contentRef = React.useRef<HTMLDivElement>(null)
  const composing = React.useRef(false)
  const interactedOutside = React.useRef(false)
  const descriptionId = React.useId()
  const changeOpen = (next: boolean) => {
    if (open === undefined) setInternalOpen(next)
    onOpenChange?.(next)
  }
  return <Dialog open={isOpen} onOpenChange={changeOpen} {...props}>
    {/* A palette is opened from the keyboard many times a day, so it opens and closes at once, with no animation. */}
    <DialogContent ref={contentRef} aria-describedby={description ? descriptionId : undefined}
      className={commandDialogMotionClassName} overlayClassName={commandDialogMotionClassName}
      onInteractOutside={() => { interactedOutside.current = true }}
      onCompositionStartCapture={() => { composing.current = true }}
      onCompositionEndCapture={() => { composing.current = false }}
      onEscapeKeyDown={event => {
        if (composing.current || event.isComposing || event.keyCode === 229) event.preventDefault()
      }}
      onOpenAutoFocus={event => {
        composing.current = false
        interactedOutside.current = false
        returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
        contentRef.current?.querySelector<HTMLInputElement>('[data-slot="command-input"]')?.focus()
        event.preventDefault()
      }}
      onCloseAutoFocus={event => {
        if (props.modal === false && interactedOutside.current) return
        if (returnFocus.current?.isConnected) { event.preventDefault(); returnFocus.current.focus() }
      }}
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription id={descriptionId}>{description}</DialogDescription>}
      </DialogHeader>
      <CommandDialogContext.Provider value={() => changeOpen(false)}>{children}</CommandDialogContext.Provider>
    </DialogContent>
  </Dialog>
}

export {
  Command, CommandDialog, CommandGroup, CommandItem, CommandSeparator, CommandShortcut, COMMAND_VIRTUAL_THRESHOLD,
  commandClassName, commandInputClassName, commandItemClassName, commandShortcutClassName, commandSeparatorClassName,
  type CommandProps, type CommandDialogProps, type CommandGroupProps, type CommandItemProps,
}
