import path from "node:path"
import * as React from "react"

import { angularTemplate, type AngularContext } from "@/lib/angular-code"
import type { AttrValue, JsxElement, JsxNode } from "@/lib/jsx-lite"
import angularParts from "@/registry/werewolf/angular/parts.json"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { expectClientParity, expectParity, ng, type Source } from "./parity"

const compiled = path.resolve(import.meta.dirname, "../../.compiled/registry/werewolf/angular/ui")
const FOLDERS = new Map(Object.entries(angularParts as Record<string, Record<string, string>>).flatMap(([folder, parts]) => Object.keys(parts).map((part) => [part, folder] as const)))

const nameOf = (type: unknown): string => {
  if (typeof type === "string") return type
  const { displayName, name, render } = type as { displayName?: string; name?: string; render?: { name?: string; displayName?: string } }
  const found = displayName || name || render?.displayName || render?.name
  if (!found) throw new Error("A React part in the test has no name")
  return found
}

/** A React element as the tree the docs print code from. Functions and data become fields of the Angular component. */
function toNode(node: React.ReactNode, fields: Record<string, unknown>): JsxNode[] {
  if (node === null || node === undefined || typeof node === "boolean") return []
  if (typeof node === "string" || typeof node === "number") return [{ type: "text", value: String(node) }]
  if (Array.isArray(node)) return node.flatMap((child) => toNode(child, fields))
  const element = node as React.ReactElement<Record<string, unknown>>
  if (element.type === React.Fragment) return toNode(element.props["children"] as React.ReactNode, fields)
  const { children, ...props } = element.props
  const value = (key: string, prop: unknown): AttrValue => {
    if (React.isValidElement(prop)) return toNode(prop, fields)[0] as JsxElement
    if (["string", "number", "boolean"].includes(typeof prop)) return prop as string
    const field = `${key.replace(/\W/g, "_")}${Object.keys(fields).length}`
    fields[field] = prop
    return { ref: field }
  }
  const entries = Object.entries(props).filter(([, prop]) => prop !== undefined && prop !== null)
  return [{ type: "element", name: nameOf(element.type), props: Object.fromEntries(entries.map(([key, prop]) => [key, value(key, prop)])), children: toNode(children as React.ReactNode, fields) }]
}

/** The Angular component the docs would print for a React element, with the parts it uses imported. */
export async function angularOf(react: React.ReactElement): Promise<Source> {
  const fields: Record<string, unknown> = {}
  const ctx: AngularContext = { names: new Set(), state: new Set() }
  const template = angularTemplate(toNode(react, fields), ctx)
  const imports: unknown[] = []
  for (const name of ctx.names) {
    if (name === "Icon") imports.push(Icon)
    else if (/^Icon[A-Z]/.test(name)) fields[name] = (await import("@tabler/icons-angular"))[name as "IconX"]
    else imports.push((await import(/* @vite-ignore */ path.join(compiled, `${FOLDERS.get(name)}.js`)))[name])
  }
  return ng(imports, template, fields)
}

/** The Angular version of a React element, printed as the docs print it, draws what React draws. */
export async function sameAsReact(react: React.ReactElement, options: { ignore?: RegExp } = {}) {
  const source = await angularOf(react)
  return expectParity(react, source, options)
}

/** The same with both mounted in the browser, for what opens at the end of the page. */
export async function sameOnPage(react: React.ReactElement, options: { ignore?: RegExp; normalize?: (html: string) => string } = {}) {
  const source = await angularOf(react)
  return expectClientParity(react, source, options)
}
