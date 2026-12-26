"use client"

import * as React from "react"
import * as PopoverPrimitive from "@radix-ui/react-popover"
import { IconChevronDown, IconCheck } from "@tabler/icons-react"
import { type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { textContentOf, useAgentCombobox } from "@/registry/werewolf/lib/agent-control"
import { useListNavigation } from "@/registry/werewolf/lib/behaviors"
import { inputGroupVariants, inputInGroupClassName } from "@/registry/werewolf/ui/input"
import {
  selectContentClassName,
  selectIndicatorClassName,
  selectItemClassName,
  selectLabelClassName,
} from "@/registry/werewolf/ui/select"

// Token bindings mirror components/combobox.spec.json. A text field with Input's box and a caret, over Select's list:
// typing filters the options, the arrow keys move through them and Enter picks one.
const comboboxListClassName = "max-h-[min(18rem,calc(var(--combobox-available-height,18rem)-2*var(--spacing-xs)-2*var(--border-width)))] overflow-y-auto outline-hidden"
// Reserve the edge margin and field gap, then keep the options scrollable in that space.
const comboboxContentClassName = cn(selectContentClassName, "max-h-(--combobox-available-height)")

const comboboxItemClassName = cn(selectItemClassName, "data-disabled:pointer-events-none data-disabled:text-text-disabled")

// Shown when the text matches no option.
const comboboxEmptyClassName = "px-sm py-sm text-sm text-text-secondary"

// spacing-xs (4px) between the field and the list, spacing-sm (8px) from the edge of the screen.
const COMBOBOX_SIDE_OFFSET = 4
const COMBOBOX_COLLISION_PADDING = 8

// A key that an input method uses while it composes. Safari sends the Enter that ends one afterwards, as key code 229.
const composing = (event: KeyboardEvent) => event.isComposing || event.keyCode === 229

// What typing is matched on: no letter case and no Latin accents. Marks of other scripts count. Unicode keeps đ whole.
const fold = (text: string) => text.toLowerCase().normalize("NFD").replace(/(\p{sc=Latn})[\u0300-\u036f]+/gu, "$1").replace(/đ/g, "d").normalize()

type ComboboxItemProps = {
  value: string
  /** What the option shows. */
  children: React.ReactNode
  /** The text typing matches and the field shows once picked, when children is not plain text. */
  textValue?: string
  disabled?: boolean
}

type ComboboxGroupProps = {
  /** The heading over the group's options. */
  heading: string
  children: React.ReactNode
}

// Combobox reads its items and groups from its children, so these only describe an option and draw nothing alone.
// Keep them direct children of Combobox or of a ComboboxGroup.
function ComboboxItem(_props: ComboboxItemProps) {
  return null
}

function ComboboxGroup(_props: ComboboxGroupProps) {
  return null
}

// The field needs its own ref, and a parent (FieldControl) may pass one too: both get the input.
function useInputRef(ref: React.Ref<HTMLInputElement> | undefined) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const setRef = React.useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
    },
    [ref]
  )
  return [inputRef, setRef] as const
}

type Option = { value: string; label: React.ReactNode; text: string; disabled: boolean; group?: string }

function optionsIn(children: React.ReactNode, group?: string): Option[] {
  return React.Children.toArray(children).flatMap((child): Option[] => {
    if (!React.isValidElement(child)) return []
    if (child.type === ComboboxGroup) {
      const { heading, children: items } = child.props as ComboboxGroupProps
      return optionsIn(items, heading)
    }
    if (child.type !== ComboboxItem) return []
    const { value, children: label, textValue, disabled = false } = child.props as ComboboxItemProps
    return [{ value, label, text: textValue ?? textContentOf(label), disabled, group }]
  })
}

type ComboboxProps = Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "size" | "onChange" | "children"> &
  VariantProps<typeof inputGroupVariants> & {
    /** The picked value, when you control it. Pair it with onValueChange. */
    value?: string
    /** The value picked on first render, when you don't control it. */
    defaultValue?: string
    onValueChange?: (value: string) => void
    open?: boolean
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    /** What the list says when the text matches no option: "No country found." */
    emptyText: string
    /** Sets aria-invalid, which draws the danger border. Pair it with error text linked through aria-describedby. */
    invalid?: boolean
    /** ComboboxItem and ComboboxGroup elements. */
    children: React.ReactNode
  }

function Combobox(comboboxProps: ComboboxProps) {
  const {
    className,
    size = "md",
    value: valueProp,
    defaultValue = "",
    onValueChange,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    emptyText,
    invalid = false,
    "aria-invalid": ariaInvalid,
    name,
    disabled = false,
    children,
    onClick,
    onKeyDown,
    onMouseDown,
    onMouseUp,
    onFocus,
    onBlur,
    ref,
    ...props
  } = comboboxProps
  const options = React.useMemo(() => optionsIn(children), [children])
  const controlled =
    valueProp !== undefined ||
    (Object.prototype.hasOwnProperty.call(comboboxProps, "value") &&
      !Object.prototype.hasOwnProperty.call(comboboxProps, "defaultValue"))
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue)
  const value = (controlled ? valueProp : uncontrolledValue) ?? ""
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen)
  const askedOpen = openProp ?? uncontrolledOpen
  // A disabled field has no list, and the app is told so.
  const open = askedOpen && !disabled
  // The text the user typed; null while they haven't, so the field shows the picked option.
  const [query, setQuery] = React.useState<string | null>(null)
  // undefined: a person opened the list before it had an option, so the first to arrive takes the highlight.
  const [highlighted, setHighlighted] = React.useState<string | null | undefined>(null)
  const [width, setWidth] = React.useState<number>()
  const [availableHeight, setAvailableHeight] = React.useState<number>()
  const boxRef = React.useRef<HTMLDivElement>(null)
  const [inputRef, setInputRef] = useInputRef(ref)
  const listId = React.useId()
  // A press is bringing focus: its release decides what is selected.
  const pressing = React.useRef(false)
  // The field's text as selected by a pick with Enter, until the person does something else; otherwise null.
  const picked = React.useRef<string | null>(null)
  const selectPicked = () => {
    const field = inputRef.current
    if (!field?.matches(":focus")) return
    field.select()
    picked.current = field.value
  }
  // The app can change that text afterwards, and it stays selected, so typing still replaces it.
  React.useLayoutEffect(() => {
    if (picked.current !== null && picked.current !== inputRef.current?.value) selectPicked()
  })

  React.useEffect(() => {
    if (!disabled || !askedOpen) return
    setUncontrolledOpen(false)
    onOpenChange?.(false)
  }, [disabled, askedOpen])

  React.useLayoutEffect(() => {
    // Also when the app closes the list: the field goes back to the picked option's text.
    if (!open) {
      setHighlighted((kept) => kept ?? null)
      return setQuery(null)
    }
    const updateHeight = () => {
      const bounds = boxRef.current?.getBoundingClientRect()
      if (!bounds) return
      const viewport = window.visualViewport
      const top = viewport?.offsetTop ?? 0
      const bottom = top + (viewport?.height ?? window.innerHeight)
      const space = Math.max(bounds.top - top, bottom - bounds.bottom)
      setAvailableHeight(Math.max(0, space - COMBOBOX_SIDE_OFFSET - COMBOBOX_COLLISION_PADDING))
    }
    updateHeight()
    window.addEventListener("resize", updateHeight)
    window.addEventListener("scroll", updateHeight, true)
    window.visualViewport?.addEventListener("resize", updateHeight)
    window.visualViewport?.addEventListener("scroll", updateHeight)
    return () => {
      window.removeEventListener("resize", updateHeight)
      window.removeEventListener("scroll", updateHeight, true)
      window.visualViewport?.removeEventListener("resize", updateHeight)
      window.visualViewport?.removeEventListener("scroll", updateHeight)
    }
  }, [open])

  const selected = options.find((o) => o.value === value)
  const shown = query ? options.filter((o) => fold(o.text).includes(fold(query))) : options
  const enabled = shown.filter((o) => !o.disabled)
  // When the highlighted option is removed, filtered out or disabled, the first match takes its place.
  const active = enabled.find((o) => o.value === highlighted) ?? (query !== null || highlighted !== null ? enabled[0] : undefined)
  const idOf = (v: string) => `${listId}${options.findIndex((o) => o.value === v)}`

  // Kept, so it stays on its option when others arrive in front of it. The list shows it from the top.
  React.useLayoutEffect(() => {
    if (!open || !active || active.value === highlighted) return
    setHighlighted(active.value)
    document.getElementById(listId)?.scrollTo?.(0, 0)
  })

  const setOpen = (next: boolean) => {
    if (next === open) return
    // The list is as wide as the field.
    if (next) setWidth(boxRef.current?.offsetWidth)
    else setQuery(null)
    if (openProp === undefined) setUncontrolledOpen(next)
    onOpenChange?.(next)
  }

  const pick = (option: Option) => {
    setQuery(null)
    if (!controlled) setUncontrolledValue(option.value)
    onValueChange?.(option.value)
    setOpen(false)
  }

  const clear = () => {
    setQuery(null)
    if (!controlled) setUncontrolledValue("")
    if (value !== "") onValueChange?.("")
    setOpen(false)
  }

  const agentOptions = React.useMemo(
    () =>
      options.map((option) => ({
        value: option.value,
        label: option.text.replace(/\s+/g, " ").trim(),
        disabled: option.disabled,
      })),
    [options],
  )

  useAgentCombobox({
    inputRef,
    value,
    options: agentOptions,
    onSelect: (selectedOption) => {
      const target = options.find((option) => option.value === selectedOption.value)
      if (target) pick(target)
    },
    onClear: clear,
  })

  const navigation = useListNavigation({
    items: enabled,
    highlighted: active?.value,
    onHighlight: (next) => {
      setHighlighted(next)
      document.getElementById(idOf(next))?.scrollIntoView({ block: "nearest" })
    },
    homeEnd: false,
    getId: idOf,
  })

  const openAt = (start: "selected" | "first" | "last") => {
    setOpen(true)
    const first = start === "last" ? enabled[enabled.length - 1] : enabled[0]
    setHighlighted(start === "selected" && selected && !selected.disabled ? selected.value : first?.value)
  }

  const groups = [...new Set(shown.map((o) => o.group))]
  const item = (option: Option) => (
    <li
      key={option.value}
      id={idOf(option.value)}
      role="option"
      data-slot="combobox-item"
      aria-selected={option.value === value}
      aria-disabled={option.disabled || undefined}
      data-disabled={option.disabled ? "" : undefined}
      data-highlighted={option === active ? "" : undefined}
      className={comboboxItemClassName}
      onPointerMove={() => option.disabled || setHighlighted(option.value)}
      onClick={() => option.disabled || pick(option)}
    >
      {option.label}
      {option.value === value && (
        <span data-slot="combobox-indicator" className={selectIndicatorClassName}>
          <IconCheck size={16} />
        </span>
      )}
    </li>
  )

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Anchor asChild>
        <div
          ref={boxRef}
          data-slot="combobox"
          data-size={size}
          className={cn(inputGroupVariants({ size }), className)}
          // A press on the box or the caret focuses the field and opens or closes the list.
          onMouseDown={(event) => {
            if (disabled || event.target === inputRef.current) return
            event.preventDefault()
            inputRef.current?.focus()
            if (open) setOpen(false)
            else openAt("selected")
          }}
        >
          <input
            ref={setInputRef}
            role="combobox"
            data-slot="combobox-input"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={open && active ? idOf(active.value) : undefined}
            autoComplete="off"
            className={inputInGroupClassName}
            value={query ?? selected?.text ?? ""}
            disabled={disabled}
            onChange={(event) => {
              picked.current = null
              setQuery(event.target.value)
              setOpen(true)
              setHighlighted(options.find((o) => !o.disabled && fold(o.text).includes(fold(event.target.value)))?.value ?? null)
            }}
            onClick={(event) => {
              onClick?.(event)
              if (!open) openAt("selected")
            }}
            onMouseDown={(event) => {
              onMouseDown?.(event)
              picked.current = null
              const field = event.currentTarget
              pressing.current = event.button === 0 && !field.matches(":focus")
              // The selection of an earlier focus would be dragged as text, not replaced by this press.
              if (pressing.current) field.ownerDocument.getSelection()?.removeAllRanges()
            }}
            // Taking focus selects the text, so typing replaces it. A press that dragged over part of it keeps that.
            onFocus={(event) => {
              onFocus?.(event)
              const field = event.currentTarget
              if (!pressing.current && !(open && query !== null) && field.matches(":focus")) field.select()
            }}
            onMouseUp={(event) => {
              onMouseUp?.(event)
              const field = event.currentTarget
              if (pressing.current && field.selectionStart === field.selectionEnd && field.matches(":focus")) {
                event.preventDefault()
                field.select()
              }
              pressing.current = false
            }}
            onBlur={(event) => {
              onBlur?.(event)
              pressing.current = false
              picked.current = null
            }}
            onKeyDown={(event) => {
              picked.current = null
              onKeyDown?.(event)
              if (event.defaultPrevented || composing(event.nativeEvent)) return
              if (open && navigation.onKeyDown(event)) return
              if (event.key === "ArrowDown") {
                event.preventDefault()
                openAt("selected")
              } else if (event.key === "ArrowUp") {
                event.preventDefault()
                openAt("last")
              } else if (event.key === "Enter" && open) {
                // Also with nothing highlighted, so an open list never submits the form.
                event.preventDefault()
                if (!active) return
                pick(active)
                selectPicked()
              } else if (event.key === "Escape" && open) {
                event.preventDefault()
                setOpen(false)
              } else if (event.key === "Tab" && open) {
                setOpen(false)
              }
            }}
            {...props}
            aria-invalid={invalid ? true : ariaInvalid}
          />
          <IconChevronDown size={size === "xl" ? 20 : 16} aria-hidden="true" />
          {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
        </div>
      </PopoverPrimitive.Anchor>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          data-slot="combobox-content"
          // A layer around the listbox, not a dialog: focus never moves into it.
          role="presentation"
          side="bottom"
          align="start"
          sideOffset={COMBOBOX_SIDE_OFFSET}
          collisionPadding={COMBOBOX_COLLISION_PADDING}
          className={comboboxContentClassName}
          style={{
            width,
            "--combobox-available-height": availableHeight === undefined ? undefined : `${availableHeight}px`,
          } as React.CSSProperties}
          // Focus stays in the field while the list is open, and a press on the field doesn't count as outside.
          onOpenAutoFocus={(event) => event.preventDefault()}
          // A press anywhere in the list keeps focus in the field, so typing goes on.
          onMouseDown={(event) => event.preventDefault()}
          onEscapeKeyDown={(event) => composing(event) && event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => {
            if (boxRef.current?.contains(event.target as Node)) event.preventDefault()
          }}
        >
          <ul id={listId} role="listbox" className={comboboxListClassName}>
            {groups.map((group) =>
              group === undefined ? (
                shown.filter((o) => o.group === undefined).map(item)
              ) : (
                <li key={group} role="presentation">
                  <ul role="group" aria-label={group}>
                    <li role="presentation" aria-hidden="true" data-slot="combobox-label" className={selectLabelClassName}>
                      {group}
                    </li>
                    {shown.filter((o) => o.group === group).map(item)}
                  </ul>
                </li>
              )
            )}
          </ul>
          {shown.length === 0 && (
            <p data-slot="combobox-empty" role="status" className={comboboxEmptyClassName}>
              {emptyText}
            </p>
          )}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

export {
  Combobox,
  ComboboxGroup,
  ComboboxItem,
  comboboxContentClassName,
  comboboxEmptyClassName,
  comboboxItemClassName,
  comboboxListClassName,
  type ComboboxGroupProps,
  type ComboboxItemProps,
  type ComboboxProps,
}
