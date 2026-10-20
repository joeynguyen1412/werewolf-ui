"use client"

import * as React from "react"
import { cn } from "@/registry/werewolf/lib/utils"
import { comboboxEmptyClassName, comboboxItemClassName, comboboxListClassName } from "@/registry/werewolf/ui/combobox"
import { selectLabelClassName, selectSeparatorClassName } from "@/registry/werewolf/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/registry/werewolf/ui/dialog"
import { Kbd } from "@/registry/werewolf/ui/kbd"

const commandClassName = "flex w-full flex-col gap-sm rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xs font-sans text-text-primary"
const commandInputClassName = [
  "h-element-md w-full rounded-element border border-border-strong bg-background-raised shadow-low px-md text-input text-text-primary transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
  "placeholder:text-text-secondary outline-hidden hover:border-border-control focus-visible:border-focus-ring focus-visible:ring-4 focus-visible:ring-border",
].join(" ")
const commandItemClassName = cn(comboboxItemClassName, "justify-start [&_svg]:shrink-0 [&_svg]:text-icon-primary data-disabled:[&_svg]:text-icon-disabled")
const commandShortcutClassName = "ms-auto shrink-0"
const commandSeparatorClassName = cn(selectSeparatorClassName, "mx-0")
const commandDialogMotionClassName = "transition-none data-[state=closed]:animate-none"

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
function matches(option: Option, query: string) {
  return [option.text, ...(option.keywords ?? [])].some(text => text.toLocaleLowerCase().includes(query))
}
function filterEntries(entries: Entry[], search: string): Entry[] {
  const query = search.trim().toLocaleLowerCase()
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
function adjacentOption(options: Option[], activeValue: string | undefined, direction: number, loop: boolean) {
  const current = options.findIndex(option => option.value === activeValue)
  const next = current + direction
  const index = loop ? (next + options.length) % options.length : Math.max(0, Math.min(options.length - 1, next))
  return options[index]?.value
}
function optionId(listId: string, value: string) {
  return `${listId}_${value.split("").map(character => character.charCodeAt(0).toString(16)).join("_")}`
}

function CommandOption({ option, id, active, onHighlight, onActivate }: {
  option: Option
  id: string
  active: boolean
  onHighlight: (value: string) => void
  onActivate: (option: Option) => void
}) {
  return <li
    id={id} role="option" data-slot="command-item" aria-selected={active}
    aria-disabled={option.disabled || undefined} data-disabled={option.disabled ? "" : undefined}
    data-highlighted={active ? "" : undefined} className={commandItemClassName}
    onMouseDown={event => event.preventDefault()}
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
  return <ul id={listId} role="listbox" aria-label={label} data-slot="command-list" className={comboboxListClassName}>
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
function useCommandState({ children, search, defaultSearch = "", onSearchChange, loop = true }: CommandProps) {
  const [internalSearch, setInternalSearch] = React.useState(defaultSearch)
  const [highlighted, setHighlighted] = React.useState<string>()
  const query = search ?? internalSearch
  const entries = filterEntries(entriesIn(children), query)
  const options = optionsIn(entries)
  const enabled = options.filter(option => !option.disabled)
  const activeValue = enabled.some(option => option.value === highlighted) ? highlighted : enabled[0]?.value
  const changeSearch = (value: string) => {
    if (search === undefined) { setInternalSearch(value); setHighlighted(undefined) }
    onSearchChange?.(value)
  }
  const navigate = (key: string) => {
    if (key === "Home") setHighlighted(enabled[0]?.value)
    else if (key === "End") setHighlighted(enabled[enabled.length - 1]?.value)
    else setHighlighted(adjacentOption(enabled, activeValue, key === "ArrowDown" ? 1 : -1, loop))
  }
  return { query, entries, options, enabled, activeValue, changeSearch, navigate, setHighlighted }
}
function Command({ className, label, placeholder = "Search actions…", emptyText = "No results found.", ...props }: CommandProps) {
  const { children, search, defaultSearch, onSearchChange, loop, ...native } = props
  const state = useCommandState({ label, children, search, defaultSearch, onSearchChange, loop })
  const closeDialog = React.useContext(CommandDialogContext)
  const listId = React.useId()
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
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    native.onKeyDown?.(event)
    if (!(event.target instanceof HTMLInputElement) || event.target !== event.currentTarget.querySelector("input")) return
    if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229 || event.defaultPrevented) return
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault(); state.navigate(event.key)
    } else if (event.key === "Enter") {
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
    <CommandResults entries={state.entries} listId={listId} label={label} activeValue={state.activeValue} onHighlight={state.setHighlighted} onActivate={activate} />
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
  Command, CommandDialog, CommandGroup, CommandItem, CommandSeparator, CommandShortcut,
  commandClassName, commandInputClassName, commandItemClassName, commandShortcutClassName, commandSeparatorClassName,
  type CommandProps, type CommandDialogProps, type CommandGroupProps, type CommandItemProps,
}
