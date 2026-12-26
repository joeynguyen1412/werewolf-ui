import type { ComponentFixture } from "@angular/core/testing"

import { mount, ng } from "./parity"

export const $ = <T extends HTMLElement = HTMLElement>(host: ParentNode, selector: string) => host.querySelector<T>(selector)!

/** Mounts a template and hands back its element and its fields, which a test reads and changes. */
export function show<Fields extends object>(imports: readonly unknown[], template: string, fields: Fields = {} as Fields) {
  const fixture = mount<Fields>(ng(imports, template, fields as Record<string, unknown>))
  return { host: fixture.nativeElement as HTMLElement, state: fixture.componentInstance, fixture, draw: () => fixture.detectChanges(), destroy: () => fixture.destroy() }
}

/** Changes a field of the component and draws it again. */
export function change<Fields>(fixture: ComponentFixture<Fields>, fields: Partial<Fields>) {
  Object.assign(fixture.componentInstance as object, fields)
  fixture.changeDetectorRef.markForCheck()
  fixture.detectChanges()
}

/** Types into a field as a person does: the text, then the input event. */
export function type(field: HTMLInputElement | HTMLTextAreaElement, text: string) {
  field.value = text
  field.dispatchEvent(new Event("input", { bubbles: true }))
}

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export const key = (element: HTMLElement, name: string, init: KeyboardEventInit = {}) => element.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init }))
