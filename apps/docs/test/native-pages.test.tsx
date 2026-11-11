// @vitest-environment jsdom
import fs from "node:fs"
import path from "node:path"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import { ComponentDoc } from "@/app/[lang]/(library)/components/component-doc"
import { nativeShotsFromNames } from "@/lib/native-shots"
import { SPECS } from "@/lib/specs"
import { repoRoot } from "./helpers/tokens"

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

describe("platform switch", () => {
  test("a component with native status offers Web, iOS and Android", () => {
    const html = markup("button")
    expect(html).toContain('data-slot="platform-switch"')
    expect(html).toContain('aria-label="Platform"')
    expect(html).toContain(">Web<")
    expect(html).toContain(">iOS<")
    expect(html).toContain(">Android<")
    expect(html).toContain("iOS pilot")
    expect(html).toContain("Android pilot")
  })

  test("a component without native status has no switch and no native badge", () => {
    const html = markup("card")
    expect(html).not.toContain('data-slot="platform-switch"')
    expect(html).not.toContain("iOS pilot")
    expect(html).not.toContain("--platform")
  })

  test("Vietnamese uses Vietnamese labels and the same three platforms", () => {
    const html = markup("button", "vi")
    expect(html).toContain('aria-label="Nền tảng"')
    expect(html).toContain(">Web<")
    expect(html).toContain(">iOS<")
    expect(html).toContain(">Android<")
    expect(html).toContain("iOS thử nghiệm")
    expect(html).toContain("Android thử nghiệm")
  })
})

describe("native usage and install", () => {
  const roots: Root[] = []

  afterEach(() => {
    for (const root of roots) root.unmount()
    roots.length = 0
    document.body.replaceChildren()
  })

  async function open(
    name: string,
    lang: "en" | "vi" = "en",
    shots?: {
      platform: "ios" | "android"
      theme: "dark" | "light"
      src: string
    }[],
  ) {
    const host = document.createElement("div")
    document.body.appendChild(host)
    const root = createRoot(host)
    roots.push(root)
    await act(async () => {
      root.render(
        <ComponentDoc spec={SPECS[name]} lang={lang} shots={shots} />,
      )
    })
    const click = async (label: string) => {
      const button = [
        ...host.querySelectorAll('[data-slot="platform-switch"] button'),
      ].find((node) => node.textContent === label)
      expect(button, label).toBeTruthy()
      await act(async () => {
        button!.dispatchEvent(new MouseEvent("click", { bubbles: true }))
      })
    }
    return { host, click }
  }

  test("web keeps the written usage and the web install command", async () => {
    const { host } = await open("button")
    const usage = host.querySelector('section[aria-labelledby="usage"]')
    const install = host.querySelector('section[aria-labelledby="install"]')
    expect(usage?.textContent).toContain("When to use")
    expect(usage?.textContent).not.toContain("WerewolfButton(")
    expect(install?.textContent).toContain("npx werewolf-ui add button")
    expect(install?.textContent).not.toContain("--platform")
  })

  test("iOS usage shows the Swift examples and the ios install command", async () => {
    const { host, click } = await open("button")
    await click("iOS")
    const usage = host.querySelector('section[aria-labelledby="usage"]')
    const install = host.querySelector('section[aria-labelledby="install"]')
    expect(usage?.textContent).toContain("WerewolfButton(action: { save() })")
    expect(usage?.textContent).not.toContain("WerewolfButton(onPress")
    expect(install?.textContent).toContain(
      "npx werewolf-ui add button --platform ios",
    )
    expect(install?.textContent).toContain(
      "npx werewolf-ui init --platform ios",
    )
  })

  test("Android usage shows the Kotlin examples and the android install command", async () => {
    const { host, click } = await open("badge", "vi")
    await click("Android")
    const usage = host.querySelector('section[aria-labelledby="usage"]')
    const install = host.querySelector('section[aria-labelledby="install"]')
    expect(usage?.textContent).toContain(
      "WerewolfBadge(variant = WerewolfBadgeVariant.Success, dot = true)",
    )
    expect(usage?.textContent).not.toContain("WerewolfBadge(variant: .success")
    expect(install?.textContent).toContain(
      "npx werewolf-ui add badge --platform android",
    )
    expect(install?.textContent).toContain(
      "npx werewolf-ui init --platform android",
    )
  })

  test("a supplied screenshot renders only on its platform", async () => {
    const shots = [
      {
        platform: "ios" as const,
        theme: "dark" as const,
        src: "/native/button-ios-dark.png",
      },
    ]
    const { host, click } = await open("button", "en", shots)
    expect(host.querySelector("img")).toBeNull()
    await click("iOS")
    const image = host.querySelector("img")
    expect(image?.getAttribute("src")).toBe("/native/button-ios-dark.png")
    expect(image?.getAttribute("alt")).toBe("Button on iOS, dark.")
    await click("Android")
    expect(host.querySelector("img")).toBeNull()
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
})

describe("native screenshots", () => {
  test("files are matched by component, platform and theme, and none are committed", () => {
    expect(
      nativeShotsFromNames("button", [
        "button-ios-dark.png",
        "button-android-light.webp",
        "card-ios-dark.png",
        "button-web-dark.png",
        "notes.txt",
      ]),
    ).toEqual([
      { platform: "ios", theme: "dark", src: "/native/button-ios-dark.png" },
      {
        platform: "android",
        theme: "light",
        src: "/native/button-android-light.webp",
      },
    ])
    const dir = path.join(repoRoot, "apps/docs/public/native")
    expect(
      fs.existsSync(dir)
        ? fs.readdirSync(dir).filter((name) => !name.startsWith("."))
        : [],
    ).toEqual([])
    expect(markup("button")).not.toContain("/native/")
  })
})
