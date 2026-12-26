import type { ComponentSpec } from "@/lib/spec"
import angularParts from "@/registry/werewolf/angular/parts.json"
import svelteParts from "@/registry/werewolf/svelte/parts.json"
import vueParts from "@/registry/werewolf/vue/parts.json"

/** True when the component has a Vue folder, so its page offers Vue code. */
export function hasVue(spec: ComponentSpec): boolean {
  return spec.name in vueParts
}

/** True when the component has a Svelte folder, so its page offers Svelte code. */
export function hasSvelte(spec: ComponentSpec): boolean {
  return spec.name in svelteParts
}

/** True when the component has an Angular file, so its page offers Angular code. */
export function hasAngular(spec: ComponentSpec): boolean {
  return spec.name in angularParts
}
