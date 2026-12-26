import path from "node:path"
import type { Type } from "@angular/core"
import * as ngCore from "@angular/core"
import { TestBed } from "@angular/core/testing"
import * as icons from "@tabler/icons-angular"
import ts from "typescript"

import * as emoji from "@/registry/werewolf/lib/emoji-data"

const compiled = path.resolve(import.meta.dirname, "../../.compiled/registry/werewolf/angular")

/**
 * The component a file of app code exports, with the app's import paths pointed at the compiled registry. A name the code
 * leaves to the app (goToPage) becomes a field from `scope`.
 */
export async function componentOf(code: string, scope: Record<string, unknown> = {}): Promise<Type<unknown>> {
  const js = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, experimentalDecorators: true, useDefineForClassFields: false } }).outputText
  const modules = new Map<string, unknown>([["@angular/core", ngCore], ["@tabler/icons-angular", icons], ["@/lib/emoji-data", emoji]])
  for (const [, from] of js.matchAll(/require\("([^"]+)"\)/g)) {
    if (modules.has(from) || from === "tslib") continue
    const file = from.replace("@/components/ui/", `${compiled}/ui/`).replace("@/lib/", `${compiled}/lib/`)
    modules.set(from, await import(/* @vite-ignore */ `${file}.js`))
  }
  const exports: { Example?: Type<unknown> } = {}
  new Function("exports", "require", js)(exports, (from: string) => modules.get(from))
  const type = exports.Example!
  for (const [name, value] of Object.entries(scope)) if (!new RegExp(`\\breadonly ${name}\\b`).test(code)) (type.prototype as Record<string, unknown>)[name] = value
  return type
}

const plain = (html: string) => html.replace(/<!--[\s\S]*?-->/g, "")

/** What a component draws once it is on the page, portals included. */
export async function pageOf(type: Type<unknown>) {
  const fixture = TestBed.createComponent(type)
  document.body.append(fixture.nativeElement)
  fixture.detectChanges()
  await new Promise((resolve) => setTimeout(resolve, 20))
  fixture.detectChanges()
  const html = plain(document.body.innerHTML)
  fixture.destroy()
  document.body.innerHTML = ""
  return html
}
