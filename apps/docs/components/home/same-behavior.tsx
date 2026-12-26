import Image, { type StaticImageData } from "next/image"
import Link from "next/link"

import { Button } from "@/registry/werewolf/ui/button"
import { Kbd } from "@/registry/werewolf/ui/kbd"
import { Logo } from "@/registry/werewolf/ui/logo"
import { cn } from "@/registry/werewolf/lib/utils"
import type { HomeCopy } from "@/lib/docs/home"
import { frameworkById } from "@/lib/frameworks"
import { localePath, type Lang } from "@/lib/i18n"
import story from "./interaction-shots/story.json"
import reactTypedDark from "./interaction-shots/react-typed-dark.webp"
import reactTypedLight from "./interaction-shots/react-typed-light.webp"
import reactPickedDark from "./interaction-shots/react-picked-dark.webp"
import reactPickedLight from "./interaction-shots/react-picked-light.webp"
import vueTypedDark from "./interaction-shots/vue-typed-dark.webp"
import vueTypedLight from "./interaction-shots/vue-typed-light.webp"
import vuePickedDark from "./interaction-shots/vue-picked-dark.webp"
import vuePickedLight from "./interaction-shots/vue-picked-light.webp"
import svelteTypedDark from "./interaction-shots/svelte-typed-dark.webp"
import svelteTypedLight from "./interaction-shots/svelte-typed-light.webp"
import sveltePickedDark from "./interaction-shots/svelte-picked-dark.webp"
import sveltePickedLight from "./interaction-shots/svelte-picked-light.webp"

type Step = "typed" | "picked"
type Theme = "dark" | "light"

// Each framework's own component, pictured by .claude/skills/verify/playground/examples/home-combobox.mjs.
const SHOTS: { id: "react" | "vue" | "svelte"; shots: Record<Step, Record<Theme, StaticImageData>> }[] = [
  { id: "react", shots: { typed: { dark: reactTypedDark, light: reactTypedLight }, picked: { dark: reactPickedDark, light: reactPickedLight } } },
  { id: "vue", shots: { typed: { dark: vueTypedDark, light: vueTypedLight }, picked: { dark: vuePickedDark, light: vuePickedLight } } },
  { id: "svelte", shots: { typed: { dark: svelteTypedDark, light: svelteTypedLight }, picked: { dark: sveltePickedDark, light: sveltePickedLight } } },
]

const STEPS: Step[] = ["typed", "picked"]

// Phones read a framework per row with the two steps side by side. From md the frameworks are the columns and the
// steps the rows, with the step names down the left.
const STEP_PLACE = ["col-start-1 md:row-start-2", "col-start-2 md:col-start-1 md:row-start-3"]
const NAME_PLACE = [
  "row-start-2 md:col-start-2",
  "row-start-4 md:col-start-3",
  "row-start-6 md:col-start-4",
]
const SHOT_PLACE = [
  ["col-start-1 row-start-3 md:col-start-2 md:row-start-2", "col-start-2 row-start-3 md:col-start-2 md:row-start-3"],
  ["col-start-1 row-start-5 md:col-start-3 md:row-start-2", "col-start-2 row-start-5 md:col-start-3 md:row-start-3"],
  ["col-start-1 row-start-7 md:col-start-4 md:row-start-2", "col-start-2 row-start-7 md:col-start-4 md:row-start-3"],
]

/**
 * "Same keys. Same result." One Combobox interaction in React, Vue and Svelte, side by side. The pictures are still, so
 * nothing moves, no framework runtime is sent to the page and the whole story reads at once.
 */
export function SameBehavior({ lang, copy }: { lang: Lang; copy: HomeCopy["behavior"] }) {
  const steps: Record<Step, { verb: string; key: string }> = {
    typed: { verb: copy.type, key: story.typed },
    picked: { verb: copy.press, key: "Enter" },
  }
  return (
    <div data-slot="same-behavior" className="flex flex-col items-start gap-lg">
      <figure className="flex w-full flex-col gap-md">
        <div className="grid w-full grid-cols-2 items-start gap-x-xs gap-y-xs overflow-clip rounded-container border border-border bg-background-page p-sm md:grid-cols-[auto_repeat(3,minmax(0,1fr))] md:p-md">
          {STEPS.map((step, column) => (
            <p
              key={step}
              data-slot="behavior-step"
              className={cn(
                "row-start-1 flex items-center justify-center gap-xs text-sm text-text-secondary md:justify-start md:self-center md:pr-sm",
                STEP_PLACE[column],
              )}
            >
              {steps[step].verb} <Kbd>{steps[step].key}</Kbd>
            </p>
          ))}
          {SHOTS.map(({ id, shots }, row) => {
            const framework = frameworkById(id)
            return (
              <div key={id} data-framework={id} className="contents">
                <p
                  className={cn(
                    "col-span-2 flex items-center justify-center gap-sm border-t border-border pt-sm text-sm text-text-primary md:col-span-1 md:row-start-1 md:border-t-0 md:pt-0",
                    NAME_PLACE[row],
                  )}
                >
                  <Logo name={framework.logo} size="sm" />
                  {framework.name}
                </p>
                {STEPS.map((step, column) => (
                  <div key={step} data-step={step} className={cn("flex min-w-0 justify-center", SHOT_PLACE[row][column])}>
                    {(["dark", "light"] as const).map((theme) => {
                      const shot = shots[step][theme]
                      return (
                        // Lazy and not displayed: a browser fetches only the theme on screen.
                        <Image
                          key={theme}
                          src={shot}
                          // Taken at two device pixels to one.
                          width={shot.width / 2}
                          height={shot.height / 2}
                          unoptimized
                          placeholder="blur"
                          loading="lazy"
                          alt={copy.alt[step].replace("{framework}", framework.name)}
                          className={cn(
                            "h-auto max-w-full",
                            theme === "dark" ? "in-data-[theme=light]:hidden" : "hidden in-data-[theme=light]:block",
                          )}
                        />
                      )
                    })}
                  </div>
                ))}
              </div>
            )
          })}
        </div>
        <figcaption className="text-sm text-text-secondary text-pretty">{copy.caption}</figcaption>
      </figure>
      <Button asChild size="md" variant="secondary">
        <Link href={localePath(lang, "/docs/interaction-testing")}>{copy.link}</Link>
      </Button>
    </div>
  )
}
