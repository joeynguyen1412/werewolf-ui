import { describe, expect, test } from "vitest"

import { Logo as ReactLogo } from "@/registry/werewolf/ui/logo"
import { sameAsReact } from "./helpers/from-react"

describe("Logo", () => {
  test.each(["sm", "md", "lg", "xl"] as const)("the werewolf mark at size %s matches React", async (size) => {
    await sameAsReact(<ReactLogo size={size} />)
  })

  test.each([
    ["a brand in its color", { name: "claude" }],
    ["a black brand", { name: "github" }],
    ["a brand in the icon color", { name: "claude", colored: false }],
    ["a full-color brand", { name: "google" }],
    ["a full-color brand drawn as an outline", { name: "google", colored: false }],
    ["a named mark", { name: "vuedotjs", label: "Vue" }],
    ["a flag", { country: "vn", size: "lg" }],
    ["a named flag", { country: "us", label: "United States" }],
    ["a class", { name: "react", class: "opacity-80" }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await sameAsReact(<ReactLogo {...(rest as object)} className={className as string | undefined} />)
  })
})
