import path from "node:path"
import * as React from "react"
import * as angularIcons from "@tabler/icons-angular"
import * as reactIcons from "@tabler/icons-react"

import { angularTemplate, type AngularContext } from "@/lib/angular-code"
import type { AttrValue, JsxElement, JsxNode } from "@/lib/jsx-lite"
import angularParts from "@/registry/werewolf/angular/parts.json"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { Portal } from "@/registry/werewolf/angular/lib/overlay"
import { expectClientParity, expectParity, ng, type Source } from "./parity"

const compiled = path.resolve(import.meta.dirname, "../../.compiled/registry/werewolf/angular/ui")
const FOLDERS = new Map(Object.entries(angularParts as Record<string, Record<string, string>>).flatMap(([folder, parts]) => Object.keys(parts).map((part) => [part, folder] as const)))

// Tabler's React icons go by "Trash"; the docs and Angular call the same icon IconTrash.
const ICONS = new Map<unknown, string>(Object.entries(reactIcons).map(([name, icon]) => [icon, name]))

/** Data of a list keeps its shape. An icon in it is the icon's data in Angular, where React takes an element. */
const toData = (prop: unknown): unknown => {
  if (React.isValidElement(prop) && ICONS.has(prop.type)) return (angularIcons as Record<string, unknown>)[ICONS.get(prop.type)!]
  // An Avatar in an item is the props of that Avatar.
  if (React.isValidElement(prop) && nameOf(prop.type) === "Avatar") return prop.props
  if (Array.isArray(prop)) return prop.map(toData)
  if (prop && Object.getPrototypeOf(prop) === Object.prototype) return Object.fromEntries(Object.entries(prop).map(([key, value]) => [key, toData(value)]))
  return prop
}

const nameOf = (type: unknown): string => {
  if (ICONS.has(type)) return ICONS.get(type)!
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
    // A template knows no Infinity, so that one is a field too.
    if (prop !== null && ["string", "number", "boolean"].includes(typeof prop) && prop !== Infinity) return prop as string
    const field = `${key.replace(/\W/g, "_")}${Object.keys(fields).length}`
    fields[field] = toData(prop)
    return { ref: field }
  }
  // null means "nothing here" for a slot, and "how far is not known" for progress.
  const entries = Object.entries(props).filter(([key, prop]) => prop !== undefined && (prop !== null || key === "progress"))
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
    else if (name === "Portal") imports.push(Portal)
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
