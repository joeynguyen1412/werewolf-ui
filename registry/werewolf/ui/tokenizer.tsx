"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { useAgentTokens } from "@/registry/werewolf/lib/agent-control"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldHasInputFocusClassName,
  fieldHasDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"
import { inputInGroupClassName } from "@/registry/werewolf/ui/input"
import { Token } from "@/registry/werewolf/ui/token"

// Token bindings mirror components/tokenizer.spec.json. Input's field box around a row of Tokens and a text field: it
// uses container corners so pill presets stay finite, starts at the control height and grows as tokens wrap.
// The text field's focus ring, disabled look and danger border show on the box through :has(). Only the text field
// draws the ring there: a token's remove button has its own.
const tokenizerCva = cva(
  [
    "flex w-full min-w-0 cursor-text flex-wrap items-center gap-xs py-xs ps-sm pe-md",
    "rounded-container",
    fieldSurfaceClassName,
    "font-sans text-input text-text-primary",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    fieldHoverClassName,
    fieldHasInputFocusClassName,
    fieldHasDisabledClassName,
    "has-aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "min-h-(--size-element-sm)",
        md: "min-h-(--size-element-md)",
        lg: "min-h-(--size-element-lg)",
        xl: "min-h-(--size-element-xl)",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

const tokenizerVariants = (...args: Parameters<typeof tokenizerCva>) => cn(tokenizerCva(...args))

// The text field takes the rest of the line, and wraps to its own line when that is too narrow to type in.
const tokenizerInputClassName = cn(inputInGroupClassName, "h-auto min-w-24 basis-24")

type TokenizerProps = Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "size" | "onChange"> &
  VariantProps<typeof tokenizerCva> & {
    /** The values, when you control them. Pair it with onValueChange. */
    value?: string[]
    /** The values on first render, when you don't control them. */
    defaultValue?: string[]
    /** The whole list after each add or remove, not only the value that changed. */
    onValueChange?: (value: string[]) => void
    /** The most values it takes; at the cap the text field stops adding. */
    max?: number
    /** Sets aria-invalid, which draws the danger border. Pair it with error text linked through aria-describedby. */
    invalid?: boolean
    /** Name of each token's remove button, with the value in it. */
    removeLabel?: (value: string) => string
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

// Keys that turn the typed text into a token.
const SEPARATORS = new Set(["Enter", ","])

function Tokenizer({
  className,
  size = "md",
  value: valueProp,
  defaultValue = [],
  onValueChange,
  max,
  name,
  disabled = false,
  removeLabel = (v) => `Remove ${v}`,
  placeholder,
  onKeyDown,
  ref,
  invalid = false,
  "aria-invalid": ariaInvalid,
  ...props
}: TokenizerProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue)
  const values = valueProp ?? uncontrolled
  const [text, setText] = React.useState("")
  const [inputRef, setInputRef] = useInputRef(ref)
  const full = max !== undefined && values.length >= max

  const change = (next: string[]) => {
    if (valueProp === undefined) setUncontrolled(next)
    onValueChange?.(next)
  }

  useAgentTokens({ inputRef, values, max, change })

  const add = () => {
    const next = text.trim()
    if (!next || full || values.includes(next)) return false
    change([...values, next])
    setText("")
    return true
  }

  const remove = (index: number) => {
    change(values.filter((_, i) => i !== index))
    inputRef.current?.focus()
  }

  return (
    <div
      data-slot="tokenizer"
      data-size={size}
      className={cn(tokenizerVariants({ size }), className)}
      // A press on the box, between the tokens, puts the caret in the text field.
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          event.preventDefault()
          inputRef.current?.focus()
        }
      }}
    >
      {values.map((v, i) => {
        const key = values.indexOf(v) === i ? v : `${v}\0${i}`
        return disabled ? (
          <Token key={key}>{v}</Token>
        ) : (
          <Token key={key} onRemove={() => remove(i)} removeLabel={removeLabel(v)}>
            {v}
          </Token>
        )
      })}
      <input
        ref={setInputRef}
        data-slot="tokenizer-input"
        className={tokenizerInputClassName}
        value={text}
        disabled={disabled}
        // At the cap the field still takes Backspace, to remove the last token, but no more text.
        readOnly={full}
        placeholder={values.length ? undefined : placeholder}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          // A key pressed during a composition belongs to the input method, not to the list.
          if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return
          // Enter adds the token instead of submitting the form; a comma never lands in the text.
          if (SEPARATORS.has(event.key) && (event.key === "," || text.trim())) {
            event.preventDefault()
            add()
          } else if (event.key === "Backspace" && text === "" && values.length > 0) {
            remove(values.length - 1)
          }
        }}
        {...props}
        aria-invalid={invalid ? true : ariaInvalid}
      />
      {name &&
        values.map((v, i) => (
          <input key={values.indexOf(v) === i ? v : `${v}\0${i}`} type="hidden" name={name} value={v} disabled={disabled} />
        ))}
    </div>
  )
}

export { Tokenizer, tokenizerInputClassName, tokenizerVariants, type TokenizerProps }
