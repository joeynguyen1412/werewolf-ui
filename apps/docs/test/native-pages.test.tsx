// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import { ComponentDoc } from "@/app/[lang]/(library)/components/component-doc"
import { resetFrameworkChoice } from "@/lib/frameworks"
import { SPECS } from "@/lib/specs"
import { hasNative } from "@/lib/native-page"
import { hasVue } from "@/lib/framework-support"
import { installCommand } from "@/lib/docs/release"
import { getDictionary } from "@/lib/dictionaries"
import { navFor } from "@/lib/nav"

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

function markup(name: string, lang: "en" | "vi" = "en") {
  return renderToStaticMarkup(<ComponentDoc spec={SPECS[name]} lang={lang} />)
}

function row(html: string, prop: string) {
  const start = html.indexOf(`data-prop="${prop}"`)
  expect(start, prop).toBeGreaterThan(-1)
  return html.slice(start, html.indexOf("</tr>", start))
}

// Which components ship native code changes as native PRs land, so these tests read it from the specs.
const nativeNames = Object.values(SPECS).filter(hasNative).map((spec) => spec.name).sort()
// A web component with no native code. Every component has a Vue, a Svelte and an Angular version, so its page offers all four.
const plain = Object.values(SPECS).find((spec) => !hasNative(spec) && (spec.guidelines?.do?.length ?? 0) > 0)!.name

describe("framework switch", () => {
  test("a component page has no platform bar: the Preview renders React and native lives in the Code tab", () => {
    const html = markup("button")
    expect(html).not.toContain('data-slot="platform-bar"')
    expect(html).not.toContain('data-slot="platform-switch"')
    expect(html).not.toContain('data-slot="native-preview"')
    expect(html).toContain('id="support"')
  })

  test("a component without native status has no support section and no native badge", () => {
    const html = markup(plain)
    expect(html).not.toContain('id="support"')
    expect(html).not.toContain("--platform")
  })

  test("Vietnamese keeps the support section", () => {
    const html = markup("button", "vi")
    expect(html).toContain('id="support"')
    expect(html).toContain("Hỗ trợ nền tảng")
  })
})

describe("native code in the Code tab", () => {
  const roots: Root[] = []

  afterEach(() => {
    for (const root of roots) root.unmount()
    roots.length = 0
    document.body.replaceChildren()
    window.localStorage.clear()
    act(() => resetFrameworkChoice())
  })

  async function open(name: string, lang: "en" | "vi" = "en") {
    const host = document.createElement("div")
    document.body.appendChild(host)
    const root = createRoot(host)
    roots.push(root)
    await act(async () => {
      root.render(<ComponentDoc spec={SPECS[name]} lang={lang} />)
    })
    const press = async (node: Element | undefined, label: string) => {
      expect(node, label).toBeTruthy()
      await act(async () => {
        node!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }))
      })
    }
    const code = async () => {
      const preview = section(host, "preview")
      await press([...preview.querySelectorAll('[role="tab"]')].find((n) => n.textContent === getDictionary(lang).componentDoc.codeTab), "Code")
      return preview
    }
    /** Opens the main preview's Code tab and picks a framework there. */
    const pick = async (label: string) => {
      const preview = await code()
      await press([...preview.querySelectorAll('[data-slot="framework-switch"] [role="tab"]')].find((n) => n.textContent === label), label)
      return preview
    }
    return { host, code, pick }
  }

  const section = (host: HTMLElement, id: string) => host.querySelector(`section[aria-labelledby="${id}"]`)!

  test("React is shown first: the written usage, no native code and the web install command", async () => {
    const { host, code } = await open("button")
    expect(section(host, "usage").textContent).toContain("When to use")
    expect(host.textContent).not.toContain("WerewolfButton(")
    expect(section(host, "install").textContent).toContain("npx werewolf-ui add button")
    expect(section(host, "install").textContent).not.toContain("--platform")
    const preview = await code()
    const names = [...preview.querySelectorAll('[data-slot="framework-switch"] [role="tab"]')].map((n) => n.textContent)
    expect(names).toEqual(["React", "Vue", "Svelte", "Angular", "SwiftUI", "Compose"])
    expect(preview.querySelector('[data-slot="framework-switch"]')?.getAttribute("aria-label")).toBe("Framework")
    expect(preview.querySelector('[data-slot="framework-code"]')?.getAttribute("data-framework")).toBe("react")
  })

  test("Vue shows the component as a Vue template, with the web install command", async () => {
    const { host, pick } = await open("button")
    const preview = await pick("Vue")
    expect(preview.querySelector('[data-slot="framework-code"]')?.getAttribute("data-framework")).toBe("vue")
    expect(preview.textContent).toContain('import { Button } from "@/components/ui/button"')
    expect(preview.textContent).toContain("<template>")
    expect(preview.querySelector('[data-slot="native-code-footer"]')).toBeNull()
    expect(section(host, "install").textContent).toContain("npx werewolf-ui add button")
  })

  test("Svelte shows the component as a Svelte component, with the web install command", async () => {
    const { host, pick } = await open("button")
    const preview = await pick("Svelte")
    expect(preview.querySelector('[data-slot="framework-code"]')?.getAttribute("data-framework")).toBe("svelte")
    expect(preview.textContent).toContain('import { Button } from "$lib/components/ui/button"')
    expect(preview.textContent).toContain('<script lang="ts">')
    expect(preview.querySelector('[data-slot="native-code-footer"]')).toBeNull()
    expect(section(host, "install").textContent).toContain("npx werewolf-ui add button")
  })

  test("Angular shows the component as an Angular component, installed from its registry URL until the CLI ships it", async () => {
    const { host, pick } = await open("button")
    const preview = await pick("Angular")
    expect(preview.querySelector('[data-slot="framework-code"]')?.getAttribute("data-framework")).toBe("angular")
    expect(preview.textContent).toContain('import { Button } from "@/components/ui/button"')
    expect(preview.textContent).toContain("<button wwButton")
    expect(preview.querySelector('[data-slot="native-code-footer"]')).toBeNull()
    expect(section(host, "install").textContent).toContain(installCommand("button", "angular"))
  })

  test("a web component with no native code offers every web framework in its Code tab", async () => {
    expect(hasVue(SPECS[plain])).toBe(true)
    const { code } = await open(plain)
    const preview = await code()
    const names = [...preview.querySelectorAll('[data-slot="framework-switch"] [role="tab"]')].map((n) => n.textContent)
    expect(names).toEqual(["React", "Vue", "Svelte", "Angular"])
  })

  test("SwiftUI shows the Swift code, the size, the status and the coverage, while the Preview stays React", async () => {
    const { host, pick } = await open("button")
    const preview = await pick("SwiftUI")
    expect(preview.querySelector('[data-slot="framework-code"]')?.getAttribute("data-framework")).toBe("swiftui")
    expect(preview.textContent).toContain("WerewolfButton(action: { save() })")
    expect(preview.textContent).toContain("Swift")
    expect(preview.querySelector('[data-slot="native-size"]')?.textContent).toBe("md · 36 pt tall · 44 pt hit area")
    expect(preview.querySelector('[data-slot="platform-status"]')?.textContent).toBe("stable")
    const coverage = preview.querySelector('[data-slot="platform-coverage"]')!
    expect(coverage.textContent).toMatch(/^\d+ of \d+ web props, \d+ of \d+ variants\./)
    expect(coverage.querySelector("a")?.getAttribute("href")).toBe("#support")
    expect(preview.querySelector('[role="tabpanel"][data-state="inactive"] button')).not.toBeNull()
    expect(host.querySelector("img")).toBeNull()
    const install = section(host, "install")
    expect(install.querySelectorAll("ol > li")).toHaveLength(2)
    expect(install.textContent).toContain("npx werewolf-ui init --platform ios")
    expect(install.textContent).toContain("npx werewolf-ui add button --platform ios")
  })

  test("Compose shows Kotlin and the android install steps in Vietnamese", async () => {
    const { host, pick } = await open("badge", "vi")
    const preview = await pick("Compose")
    expect(preview.textContent).toContain("Kotlin")
    expect(preview.textContent).toContain("WerewolfBadge(")
    expect(preview.textContent).not.toContain("WerewolfBadge(variant: .success")
    const install = section(host, "install")
    expect(install.textContent).toContain("npx werewolf-ui init --platform android")
    expect(install.textContent).toContain("npx werewolf-ui add badge --platform android")
  })

  test("the code footer lists what differs on the platform, each group with a word label", async () => {
    const { pick } = await open("button")
    const preview = await pick("SwiftUI")
    const differences = preview.querySelector('[data-slot="platform-differences"]')!
    expect(differences.textContent).toContain("Different on iOS")
    expect(differences.querySelector('[data-difference="native"]')?.textContent).toContain("Native only")
    expect(differences.querySelector('[data-difference="native"]')?.textContent).toContain("onPress")
    expect(differences.querySelector('[data-difference="web"]')?.textContent).toContain("Web only")
    expect(differences.querySelector('[data-difference="web"]')?.textContent).toContain("asChild")
    const deferred = differences.querySelector('[data-difference="deferred"]')!
    expect(deferred.textContent).toContain("Deferred")
    expect(deferred.textContent).toContain("variant: glossy")
  })

  test("a pick switches every cell, and a cell without that code says so and shows React", async () => {
    const { host, pick } = await open("button")
    await pick("Compose")
    const examples = section(host, "examples")
    expect(examples.textContent).toContain("WerewolfButton(onClick = { save() })")
    expect(examples.textContent).not.toContain("WerewolfButton(action:")
    expect(examples.textContent).toContain("No Compose code here yet. The React code is shown.")
    expect(examples.querySelector('[data-slot="platform-differences"]')).toBeNull()
  })

  test("accessibility adds the platform rows and keeps the keyboard table and notes", async () => {
    const { host, pick } = await open("button")
    await pick("SwiftUI")
    const native = host.querySelector('[data-slot="native-a11y"]')!
    expect(native.textContent).toContain("iOS accessibility")
    expect(native.textContent).toContain("isButton")
    await pick("Compose")
    expect(host.querySelector('[data-slot="native-a11y"]')?.textContent).toContain("Button")
    expect(section(host, "a11y").textContent).toContain("Keys")
  })

  test("the pick is kept for the next page and falls back to React where a page has no native code", async () => {
    const first = await open("button")
    await first.pick("SwiftUI")
    expect(window.localStorage.getItem("werewolf-docs-framework")).toBe("swiftui")
    const next = await open("badge")
    expect(section(next.host, "install").textContent).toContain("--platform ios")
    const web = await open(plain)
    expect(section(web.host, "install").textContent).not.toContain("--platform")
  })
})

describe("platform support section", () => {
  test("one row per prop and indented rows for deferred values, with Yes, Deferred and No", () => {
    const html = markup("button")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    expect(rowOf("onPress")).toContain("|No|Yes|Yes|")
    expect(rowOf("asChild")).toContain("|Yes|No|No|")
    expect(rowOf("variant:glossy")).toContain("glossy|Yes|Deferred|Deferred|")
    expect(rowOf("disabled")).toContain("|Yes|Yes|Yes|")
    for (const col of ["Name", "Web", "iOS", "Android", "Note"]) expect(table).toContain(`>${col}<`)
    expect(html).toContain("overflow-x-auto")
  })

  test("a native ToggleGroup lists multiple, dir, loop and the arrow keys as deferred", () => {
    const html = markup("toggle-group")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    expect(rowOf("type:multiple")).toContain("multiple|Yes|Deferred|Deferred|")
    expect(rowOf("dir")).toContain("|Yes|Deferred|Deferred|")
    expect(rowOf("loop")).toContain("|Yes|Deferred|Deferred|")
    for (const keys of ["ArrowLeft, ArrowRight", "ArrowUp, ArrowDown", "Home, End"]) {
      expect(rowOf(`keyboard:${keys}`)).toContain(`${keys}|Yes|Deferred|Deferred|`)
    }
    expect(rowOf("value")).toContain("|Yes|Yes|Yes|")
  })

  test("a native Counter lists its keyboard and typing rows as deferred and keeps the step props", () => {
    const html = markup("counter")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    for (const keys of ["ArrowUp / ArrowDown", "Home / End", "Enter"]) {
      expect(rowOf(`keyboard:${keys}`)).toContain(`${keys}|Yes|Deferred|Deferred|`)
    }
    expect(rowOf("name")).toContain("|Yes|Deferred|Deferred|")
    expect(rowOf("required")).toContain("|Yes|Deferred|Deferred|")
    expect(rowOf("min")).toContain("|Yes|Yes|Yes|")
    expect(rowOf("step")).toContain("|Yes|Yes|Yes|")
  })

  test("a native NumberInput lists its deferred props, parts and keyboard rows while keeping step and field props", () => {
    const html = markup("number-input")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    for (const prop of ["formatOptions", "largeStep", "locale", "name", "required", "scrub"]) {
      expect(rowOf(prop)).toContain("|Yes|Deferred|Deferred|")
    }
    for (const keys of ["ArrowUp / ArrowDown", "PageUp / PageDown", "Home / End", "Escape"]) {
      expect(rowOf(`keyboard:${keys}`)).toContain(`${keys}|Yes|Deferred|Deferred|`)
    }
    expect(rowOf("value")).toContain("|Yes|Yes|Yes|")
    expect(rowOf("clampOnBlur")).toContain("|Yes|Yes|Yes|")
    expect(rowOf("showStepButtons")).toContain("|Yes|Yes|Yes|")
  })

  test("a native Slider lists its deferred props and keyboard rows, haptics as native only and label on every platform", () => {
    const html = markup("slider")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    for (const prop of ["marks", "name", "thumbLabels", "showValue", "formatValue", "orientation"]) {
      expect(rowOf(prop)).toContain("|Yes|Deferred|Deferred|")
    }
    for (const keys of ["PageUp, PageDown", "Home, End"]) {
      expect(rowOf(`keyboard:${keys}`)).toContain(`${keys}|Yes|Deferred|Deferred|`)
    }
    for (const prop of ["value", "defaultValue", "onValueChange", "onValueCommit", "min", "max", "step", "variant"]) {
      expect(rowOf(prop)).toContain("|Yes|Yes|Yes|")
    }
    expect(rowOf("haptics")).toContain("|No|Yes|Yes|")
    expect(rowOf("label")).toContain("|Yes|Yes|Yes|")
  })

  test("a native DataTrend page lists trendLabels as deferred and the direction words as native props", () => {
    const html = markup("data-trend")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const row = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    expect(row("trend")).toContain("|Yes|Yes|Yes|")
    expect(row("upLabel")).not.toContain("|Yes|Yes|Yes|")
    expect(table).toContain('data-support-row="trendLabels"')
  })

  test("a native Metadata page says the list is not generated and keeps its props", () => {
    const html = markup("metadata")
    expect(html).toContain("Not generated: Metadata (the list).")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    for (const key of ["orientation", "label", "leadingIcon"]) {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      expect(table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")).toContain("|Yes|Yes|Yes|")
    }
  })

  test("a native Timeline marks its web only props as not on native and its native only props as not on web", () => {
    const html = markup("timeline")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    for (const key of ["orientation", "statusLabels", "dateTime", "current", "scrollLabel"]) expect(rowOf(key)).toContain("|Yes|No|No|")
    for (const key of ["size", "status", "icon", "avatar", "time", "description"]) expect(rowOf(key)).toContain("|Yes|Yes|Yes|")
    for (const key of ["last", "statusLabel", "label", "content"]) expect(rowOf(key)).toContain("|No|Yes|Yes|")
  })

  test("a native EmojiPicker lists showPreview and desktop keyboard rows as deferred and keeps frequent and columns", () => {
    const html = markup("emoji-picker")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    expect(rowOf("showPreview")).toContain("|Yes|Deferred|Deferred|")
    for (const keys of ["Arrow Down", "Arrow keys", "Home / End", "Enter / Space", "Tab"]) {
      expect(rowOf(`keyboard:${keys}`)).toContain(`${keys}|Yes|Deferred|Deferred|`)
    }
    for (const key of ["onEmojiSelect", "frequent", "categories", "columns", "autoFocus", "labels"]) {
      expect(rowOf(key)).toContain("|Yes|Yes|Yes|")
    }
  })

  test("a native MessageActions lists popover and desktop keyboard rows as deferred and keeps all action handlers", () => {
    const html = markup("message-actions")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    for (const keys of ["Tab", "Arrow Left / Arrow Right", "Home / End", "Enter / Space", "Escape"]) {
      expect(rowOf(`keyboard:${keys}`)).toContain(`${keys}|Yes|Deferred|Deferred|`)
    }
    for (const key of ["onReact", "quickReactions", "frequentEmoji", "onReply", "onForward", "pinned", "onPinnedChange", "onSelect", "labels"]) {
      expect(rowOf(key)).toContain("|Yes|Yes|Yes|")
    }
  })

  test("a native Accordion lists type, headingLevel and keyboard rows as deferred and keeps collapsible, value and disabled", () => {
    const html = markup("accordion")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    expect(rowOf("type")).toContain("|Yes|Deferred|Deferred|")
    expect(rowOf("headingLevel")).toContain("|Yes|Deferred|Deferred|")
    for (const keys of ["Space, Enter", "ArrowDown, ArrowUp", "Home, End", "Tab"]) {
      expect(rowOf(`keyboard:${keys}`)).toContain(`${keys}|Yes|Deferred|Deferred|`)
    }
    for (const key of ["collapsible", "value", "disabled"]) expect(rowOf(key)).toContain("|Yes|Yes|Yes|")
    expect(rowOf("title")).toContain("|No|Yes|Yes|")
  })

  test("a native ButtonGroup supports attached, size, variant, orientation and fullWidth and lists glossy variants as deferred", () => {
    const html = markup("button-group")
    expect(html).not.toContain("Not generated: ButtonGroupSeparator.")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    for (const key of ["attached", "size", "orientation", "fullWidth"]) expect(rowOf(key)).toContain("|Yes|Yes|Yes|")
    expect(rowOf("variant")).toContain("|Yes|Yes|Yes|Deferred on iOS and Android: glossy, destructive-glossy.|")
  })

  test("a native AvatarStack marks children as web only, keeps max and size, and adds count and onPress", () => {
    const html = markup("avatar-stack")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    expect(rowOf("children")).toContain("|Yes|No|No|")
    for (const key of ["max", "size", "label"]) expect(rowOf(key)).toContain("|Yes|Yes|Yes|")
  })

  test("a native GroupAvatar marks members as deferred, keeps alt and size, and adds count", () => {
    const html = markup("group-avatar")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    expect(rowOf("members")).toContain("|Yes|Deferred|Deferred|")
    for (const key of ["alt", "size"]) expect(rowOf(key)).toContain("|Yes|Yes|Yes|")
    expect(rowOf("count")).toContain("|No|Yes|Yes|")
  })

  test("a native Checklist marks items, value, progressText, headingLevel and labels as deferred, keeps title, description, readOnly and showProgress, and adds item props", () => {
    const html = markup("checklist")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    for (const key of ["items", "value", "defaultValue", "onValueChange", "progressText", "headingLevel", "labels"]) {
      expect(rowOf(key)).toContain("|Yes|No|No|")
    }
    for (const key of ["title", "description", "readOnly", "showProgress"]) {
      expect(rowOf(key)).toContain("|Yes|Yes|Yes|")
    }
    for (const key of ["progressLabel", "completedCount", "totalCount", "checked", "onCheckedChange", "first"]) {
      expect(rowOf(key)).toContain("|No|Yes|Yes|")
    }
  })

  test("a native Toast lists position, duration, open and F8 as deferred and keeps the surface props", () => {
    const html = markup("toast")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    for (const name of ["position", "duration", "open", "onOpenChange"]) expect(rowOf(name)).toContain("|Yes|No|No|Only on web.")
    expect(rowOf("keyboard:F8")).toContain("F8|Yes|Deferred|Deferred|")
    expect(rowOf("variant")).toContain("|Yes|Yes|Yes|")
    expect(rowOf("dismissible")).toContain("|Yes|Yes|Yes|")
  })

  test("a native AlertDialog keeps open and the native title and description, and defers defaultOpen, sm and the trigger", () => {
    const html = markup("alert-dialog")
    expect(html).toContain("Not generated: AlertDialogTrigger.")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    expect(rowOf("defaultOpen")).toContain("|Yes|No|No|")
    for (const key of ["open", "onOpenChange"]) expect(rowOf(key)).toContain("|Yes|Yes|Yes|")
    for (const key of ["title", "description", "media"]) expect(rowOf(key)).toMatch(/\|No\|Yes\|Yes\|/)
  })

  test("a native Dialog defers size, dismissible, modal and the corner close, and lists its sub-components as not generated", () => {
    const html = markup("dialog")
    expect(html).toContain("Not generated: DialogBody, DialogClose, DialogTrigger.")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    for (const key of ["size", "dismissible"]) expect(rowOf(key)).toContain("|Yes|Deferred|Deferred|")
    for (const key of ["open", "onOpenChange"]) expect(rowOf(key)).toContain("|Yes|Yes|Yes|")
  })

  test("a native Popover supports open, onOpenChange, modal, side and align, defers defaultOpen and sideOffset, and notes PopoverAnchor and PopoverClose as not generated", () => {
    const html = markup("popover")
    expect(html).toContain("Not generated: PopoverAnchor, PopoverClose.")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    for (const key of ["open", "onOpenChange", "modal", "side", "align"]) expect(rowOf(key)).toContain("|Yes|Yes|Yes|")
    for (const key of ["defaultOpen", "sideOffset"]) expect(rowOf(key)).toContain("|Yes|No|No|")
  })

  test("a native Carousel supports count, label, index, defaultIndex, onIndexChange and loop, and defers labels", () => {
    const html = markup("carousel")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    expect(rowOf("labels")).toContain("|Yes|No|No|")
    for (const key of ["label", "index", "defaultIndex", "onIndexChange", "loop"]) expect(rowOf(key)).toContain("|Yes|Yes|Yes|")
    expect(rowOf("count")).toContain("|No|Yes|Yes|")
  })

  test("a native Stepper supports orientation and size, defers steps/current/onStepSelect/statusLabels, and adds StepperItem native props", () => {
    const html = markup("stepper")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    for (const key of ["orientation", "size"]) expect(rowOf(key)).toContain("|Yes|Yes|Yes|")
    for (const key of ["steps", "current", "onStepSelect", "statusLabels"]) expect(rowOf(key)).toContain("|Yes|No|No|")
    for (const key of ["status", "previousStep", "onPress"]) expect(rowOf(key)).toMatch(/\|No\|Yes\|Yes\|/)
  })

  test("a native CodeBlock supports code, language, filename, variant, size, showLineNumbers, startLine, showCopyButton, onCopy and defers highlight/wrap/maxHeight/labels", () => {
    const html = markup("code-block")
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    for (const key of ["code", "language", "filename", "variant", "size", "showLineNumbers", "startLine", "showCopyButton", "onCopy"]) {
      expect(rowOf(key)).toContain("|Yes|Yes|Yes|")
    }
    for (const key of ["highlightLines", "wrap", "showWrapButton", "highlight", "maxHeight", "labels"]) {
      expect(rowOf(key)).toContain("|Yes|Deferred|Deferred|")
    }
    expect(rowOf("copyLabel")).toMatch(/\|No\|Yes\|Yes\|/)
  })

  test("the selected platform's column is highlighted", async () => {
    const root = document.createElement("div")
    document.body.appendChild(root)
    const r = createRoot(root)
    await act(async () => r.render(<ComponentDoc spec={SPECS.switch} lang="en" />))
    expect(root.querySelector('td.bg-accent-muted')).toBeNull()
    const preview = root.querySelector('section[aria-labelledby="preview"]')!
    for (const label of ["Code", "Compose"]) {
      const selector = label === "Code" ? '[role="tab"]' : '[data-slot="framework-switch"] [role="tab"]'
      const tab = [...preview.querySelectorAll(selector)].find((n) => n.textContent === label)!
      await act(async () => {
        tab.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }))
      })
    }
    const lit = [...root.querySelectorAll("td.bg-accent-muted, th.bg-accent-muted")]
    expect(lit.length).toBeGreaterThan(1)
    expect(lit.every((cell) => cell.getAttribute("data-platform") === "android")).toBe(true)
    r.unmount()
    root.remove()
    window.localStorage.clear()
    act(() => resetFrameworkChoice())
  })
})

describe("do and don't cards", () => {
  test("use the soft status fill with no colored outline, on native and non-native pages", () => {
    for (const name of ["button", plain]) {
      const html = markup(name)
      const section = html.slice(html.indexOf('aria-labelledby="guidelines"'))
      expect(section, name).toContain('data-kind="do"')
      expect(section, name).toContain("bg-background-success")
      expect(section, name).toContain("bg-background-danger")
      expect(section, name).toContain("text-text-success")
      expect(section, name).toContain("text-text-danger")
      expect(section, name).not.toContain("border-border-success")
      expect(section, name).not.toContain("border-border-danger")
    }
  })
})

describe("props table", () => {
  test("marks platform-only props and deferred props and values", () => {
    const button = markup("button")
    const asChild = row(button, "asChild")
    expect(asChild).toContain("Only on web.")
    expect(asChild).toContain("Not generated for iOS and Android.")
    expect(row(button, "variant")).toContain(
      "Deferred on iOS and Android: glossy, destructive-glossy.",
    )
    expect(row(button, "onPress")).toContain("Only on iOS, Android.")
    expect(row(button, "disabled")).not.toContain("Only on")
    expect(row(button, "disabled")).not.toContain("Deferred")
    expect(row(button, "disabled")).not.toContain("Not generated")

    const input = markup("input")
    expect(row(input, "keyboard")).toContain("Only on iOS, Android.")
    expect(row(input, "type")).toContain("Only on web.")
    expect(row(input, "type")).toContain("Not generated for iOS and Android.")

    const vi = markup("button", "vi")
    expect(row(vi, "asChild")).toContain("Chỉ trên web.")
    expect(row(vi, "asChild")).toContain("Chưa tạo cho iOS và Android.")
    expect(row(vi, "variant")).toContain(
      "Chưa tạo trên iOS và Android: glossy, destructive-glossy.",
    )
  })

  test("otp-input has a support section and deferred props", () => {
    const html = markup("otp-input")
    expect(html).toContain('id="support"')
    expect(row(html, "defaultValue")).toContain("Not generated for iOS and Android.")
    expect(row(html, "required")).toContain("Not generated for iOS and Android.")
    expect(row(html, "name")).toContain("Not generated for iOS and Android.")
  })

  test("date-picker has a support section and deferred props", () => {
    const html = markup("date-picker")
    expect(html).toContain('id="support"')
    expect(row(html, "defaultValue")).toContain("Not generated for iOS and Android.")
    expect(row(html, "locale")).toContain("Not generated for iOS and Android.")
    expect(row(html, "modal")).toContain("Not generated for iOS and Android.")
    expect(row(html, "numberOfMonths")).toContain("Not generated for iOS and Android.")
  })

  test("time-picker has a support section and deferred props", () => {
    const html = markup("time-picker")
    expect(html).toContain('id="support"')
    expect(row(html, "defaultValue")).toContain("Not generated for iOS and Android.")
    expect(row(html, "modal")).toContain("Not generated for iOS and Android.")
    expect(row(html, "name")).toContain("Not generated for iOS and Android.")
    expect(row(html, "invalid")).not.toContain("Not generated")
  })

  test("conversation-list has a support section and deferred web props", () => {
    const html = markup("conversation-list")
    expect(html).toContain('id="support"')
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    expect(rowOf("href")).toContain("|Yes|No|No|")
    expect(rowOf("asChild")).toContain("|Yes|No|No|")
    expect(rowOf("labels")).toContain("|Yes|No|No|")
    expect(rowOf("dateTime")).toContain("|Yes|Deferred|Deferred|")
    expect(rowOf("active")).toContain("|Yes|Yes|Yes|")
    expect(rowOf("typing")).toContain("|Yes|Yes|Yes|")
    expect(rowOf("unread")).toContain("|Yes|Yes|Yes|")
    expect(rowOf("onPress")).toContain("|No|Yes|Yes|")
    expect(row(html, "dateTime")).toContain("Not generated for iOS and Android.")
  })

  test("message-list has a support section and deferred selection props", () => {
    const html = markup("message-list")
    expect(html).toContain('id="support"')
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    expect(rowOf("label")).toContain("|Yes|Yes|Yes|")
    expect(rowOf("typing")).toContain("|Yes|Yes|Yes|")
    expect(rowOf("typingUsers")).toContain("|Yes|Yes|Yes|")
    expect(rowOf("typingVariant")).toContain("|Yes|Yes|Yes|")
    expect(rowOf("stickToBottom")).toContain("|Yes|Yes|Yes|")
    expect(rowOf("selectionMode")).toContain("|Yes|Deferred|Deferred|")
    expect(rowOf("selected")).toContain("|Yes|Deferred|Deferred|")
    expect(row(html, "selectionMode")).toContain("Not generated for iOS and Android.")
  })

  test("composer has a support section and deferred web props", () => {
    const html = markup("composer")
    expect(html).toContain('id="support"')
    const table = html.slice(html.indexOf('data-slot="platform-support"'), html.indexOf("</table>", html.indexOf('data-slot="platform-support"')))
    const rowOf = (key: string) => {
      const start = table.indexOf(`data-support-row="${key}"`)
      expect(start, key).toBeGreaterThan(-1)
      return table.slice(start, table.indexOf("</tr>", start)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")
    }
    expect(rowOf("autoFocus")).toContain("|Yes|Yes|Yes|")
    expect(rowOf("maxRows")).toContain("|Yes|Yes|Yes|")
    expect(rowOf("onTypingChange")).toContain("|Yes|No|No|")
    expect(rowOf("submitOnEnter")).toContain("|Yes|No|No|")
    expect(rowOf("labels")).toContain("|Yes|No|No|")
    expect(row(html, "onTypingChange")).toContain("Not generated for iOS and Android.")
  })

  test("wave-7 native components have support sections and accurate deferred rows", () => {
    for (const name of ["collapsible", "copy-button", "tool-call", "citation", "toolbar", "logo", "phone-input"]) {
      const html = markup(name)
      expect(html, name).toContain('id="support"')
    }
    expect(markup("collapsible")).toContain("Not generated: CollapsibleTrigger, CollapsibleContent.")
    expect(row(markup("toolbar"), "loop")).toContain("Not generated for iOS and Android.")
    expect(row(markup("toolbar"), "dir")).toContain("Not generated for iOS and Android.")
    expect(row(markup("phone-input"), "name")).toContain("Not generated for iOS and Android.")
    expect(row(markup("phone-input"), "required")).toContain("Not generated for iOS and Android.")
    expect(row(markup("logo"), "name")).not.toContain("Not generated")
    expect(row(markup("logo"), "country")).not.toContain("Not generated")
    expect(row(markup("copy-button"), "timeout")).not.toContain("Not generated")
    expect(row(markup("tool-call"), "status")).not.toContain("Not generated")
    expect(row(markup("citation"), "showDomain")).not.toContain("Not generated")
  })
})

describe("components sidebar", () => {
  test("no entry carries a label after its title, native or not", () => {
    for (const lang of ["en", "vi"] as const) {
      const items = navFor(lang, getDictionary(lang), "components").flatMap((g) => g.items)
      expect(items.some((i) => "trailing" in i)).toBe(false)
      expect(items.some((i) => i.href.endsWith(`/${nativeNames[0]}`))).toBe(true)
    }
  })
})
