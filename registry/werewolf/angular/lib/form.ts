import { DestroyRef, Directive, InjectionToken, Injector, afterNextRender, booleanAttribute, computed, inject, input, model, output } from "@angular/core"

import { Part } from "@/registry/werewolf/angular/lib/part"

/** What a Field hands to the one control in it that has `wwFieldControl`. */
export type FieldControlState = {
  readonly id: () => string
  readonly name: () => string | undefined
  readonly required: () => boolean
  readonly disabled: () => boolean
  readonly invalid: () => boolean
  /** The ids of the description and the error that show, for aria-describedby. */
  readonly describedBy: () => string | null
  /** A component that reads this sets its own attributes; on a native element wwFieldControl does. */
  claim: () => void
}
export const FIELD_CONTROL = new InjectionToken<FieldControlState>("werewolf-field-control")

/** The Field a control is in, when it has `wwFieldControl`. Call it in a constructor or a field. */
export function useFieldControl(): FieldControlState | null {
  const field = inject(FIELD_CONTROL, { self: true, optional: true })
  field?.claim()
  return field
}

/** What a form control takes apart from `disabled`, which a DatePicker reads in its own way. */
@Directive()
export abstract class FieldPart extends Part {
  protected readonly field = useFieldControl()
  readonly idInput = input<string>(undefined, { alias: "id" })
  readonly nameInput = input<string>(undefined, { alias: "name" })
  readonly requiredInput = input(false, { alias: "required", transform: booleanAttribute })
  /** Sets aria-invalid, which draws the danger border. Pair it with error text linked through aria-describedby. */
  readonly invalid = input(false, { transform: booleanAttribute })
  /** Set by a form: an invalid field draws its error once the person has left it. On its own a control shows it at once. */
  readonly touched = model(true)
  /** Focus left the control. */
  readonly touch = output<void>()
  readonly ariaLabel = input<string | null>(null, { alias: "aria-label" })
  readonly ariaLabelledby = input<string | null>(null, { alias: "aria-labelledby" })
  readonly ariaDescribedbyInput = input<string | null>(null, { alias: "aria-describedby" })
  readonly ariaInvalid = input<boolean | "true" | "false" | null>(null, { alias: "aria-invalid" })

  // What is set on the control itself wins over what its Field says.
  readonly id = computed(() => this.idInput() ?? this.field?.id())
  readonly name = computed(() => this.nameInput() ?? this.field?.name())
  readonly required = computed(() => this.requiredInput() || Boolean(this.field?.required()))
  readonly ariaDescribedby = computed(() => this.ariaDescribedbyInput() ?? this.field?.describedBy() ?? null)

  protected showInvalid(): "true" | null {
    return this.field?.invalid() || (this.invalid() && this.touched()) || String(this.ariaInvalid()) === "true" ? "true" : null
  }

  protected leave() {
    this.touched.set(true)
    this.touch.emit()
  }
}

/**
 * What every form control here takes. Next to its `value` or `checked` model it is all a form needs, so a control works
 * with `[(value)]`, with a signal form's `[formField]`, and from Angular 22 with `formControl` and `ngModel`.
 */
@Directive()
export abstract class FormPart extends FieldPart {
  readonly disabledInput = input(false, { alias: "disabled", transform: booleanAttribute })
  readonly disabled = computed(() => this.disabledInput() || Boolean(this.field?.disabled()))
}

/**
 * Puts a control back to what it started with when its form is reset, as a native control goes back to its default.
 * `element` is the native field the form submits, or the part around several (`setDefaults` then sets each one's default),
 * and `read` gives the current value. Returns the first value.
 */
export function useFormReset<T>(element: () => HTMLElement | undefined, read: () => T, write: (value: T) => void, setDefaults?: (initial: T) => void): () => T | undefined {
  const destroyRef = inject(DestroyRef)
  let initial: T | undefined
  afterNextRender(() => {
    initial = read()
    const first = element()
    const isField = first instanceof HTMLInputElement || first instanceof HTMLTextAreaElement
    const value = isField ? first.value : ""
    const checked = first instanceof HTMLInputElement && first.checked
    // A field in a closed section is not on the page yet, so it listens on the whole document.
    const root = first?.getRootNode()
    const page = root instanceof ShadowRoot ? root : first?.ownerDocument
    const reset = (event: Event) => {
      const now = element() as (HTMLElement & { form?: HTMLFormElement | null }) | undefined
      if (event.defaultPrevented || !now || event.target !== (now.form ?? now.closest("form"))) return
      // Angular sets properties, so a field has no default of its own yet for the browser to go back to.
      if (now instanceof HTMLInputElement || now instanceof HTMLTextAreaElement) now.defaultValue = value
      if (now instanceof HTMLInputElement) now.defaultChecked = checked
      setDefaults?.(initial as T)
      if (read() !== initial) write(initial as T)
    }
    page?.addEventListener("reset", reset)
    destroyRef.onDestroy(() => page?.removeEventListener("reset", reset))
  })
  return () => initial
}

/** A form that listens for input or change hears a pick, as it would from a native control. */
export function useAnnounce(control: () => HTMLElement | undefined): () => void {
  const injector = inject(Injector)
  return () =>
    afterNextRender(
      () => {
        for (const type of ["input", "change"]) control()?.dispatchEvent(new Event(type, { bubbles: true }))
      },
      { injector },
    )
}
