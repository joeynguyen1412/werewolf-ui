import { DestroyRef, Directive, Injector, afterNextRender, booleanAttribute, inject, input, model, output } from "@angular/core"

import { Part } from "@/registry/werewolf/angular/lib/part"

/**
 * What every form control here takes. Next to its `value` or `checked` model it is all a form needs, so a control works
 * with `[(value)]`, with a signal form's `[formField]`, and from Angular 22 with `formControl` and `ngModel`.
 */
@Directive()
export abstract class FormPart extends Part {
  readonly id = input<string>()
  readonly name = input<string>()
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly required = input(false, { transform: booleanAttribute })
  /** Sets aria-invalid, which draws the danger border. Pair it with error text linked through aria-describedby. */
  readonly invalid = input(false, { transform: booleanAttribute })
  /** Set by a form: an invalid field draws its error once the person has left it. On its own a control shows it at once. */
  readonly touched = model(true)
  /** Focus left the control. */
  readonly touch = output<void>()
  readonly ariaDescribedby = input<string | null>(null, { alias: "aria-describedby" })
  readonly ariaInvalid = input<boolean | "true" | "false" | null>(null, { alias: "aria-invalid" })

  protected showInvalid(): "true" | null {
    return (this.invalid() && this.touched()) || String(this.ariaInvalid()) === "true" ? "true" : null
  }

  protected leave() {
    this.touched.set(true)
    this.touch.emit()
  }
}

type Field = HTMLInputElement | HTMLTextAreaElement

/**
 * Puts a control back to what it started with when its form is reset, as a native control goes back to its default.
 * `field` is the native field the form submits, `read` gives the current value. Returns the first value.
 */
export function useFormReset<T>(field: () => Field | undefined, read: () => T, write: (value: T) => void): () => T | undefined {
  const destroyRef = inject(DestroyRef)
  let initial: T | undefined
  afterNextRender(() => {
    initial = read()
    const first = field()
    const value = first?.value ?? ""
    const checked = first instanceof HTMLInputElement && first.checked
    const page = first?.getRootNode()
    const reset = (event: Event) => {
      const native = field()
      if (event.defaultPrevented || !native?.form || event.target !== native.form) return
      // Angular sets properties, so the field has no default of its own yet for the browser to go back to.
      native.defaultValue = value
      if (native instanceof HTMLInputElement) native.defaultChecked = checked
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
