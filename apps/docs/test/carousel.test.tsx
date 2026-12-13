// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import { expectKeySteps } from "./helpers/keyboard"
import spec from "../../../components/carousel.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Carousel,
  carouselDotClassName,
  carouselPillClassName,
  carouselStepClassName,
  carouselTrackClassName,
  carouselViewportClassName,
} from "@/registry/werewolf/ui/carousel"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const carouselSpec = spec as ComponentSpec
const classesOf = (s: string) => new Set(s.split(/\s+/))

function Photos({
  loop = true,
  index,
  onIndexChange,
}: {
  loop?: boolean
  index?: number
  onIndexChange?: (index: number) => void
}) {
  return (
    <Carousel label="Places" loop={loop} index={index} onIndexChange={onIndexChange}>
      <img alt="Coast" />
      <img alt="Ridge" />
      <img alt="Lake" />
    </Carousel>
  )
}

describe("Carousel markup", () => {
  test("names the region, clips one slide, and puts the dots on a glass pill", () => {
    const out = renderToStaticMarkup(<Photos />)
    expect(out).toContain('data-slot="carousel"')
    expect(out).toContain('role="region"')
    expect(out).toContain('aria-roledescription="carousel"')
    expect(out).toContain('aria-label="Places"')
    expect(out).toContain('aria-label="Previous slide"')
    expect(out).toContain('aria-label="Next slide"')
    expect(out).toContain("material-thin")
    expect(out).toContain("rounded-full")
    expect(out.match(/data-slot="carousel-indicator"/g)).toHaveLength(3)
    expect(out).toContain('aria-current="true"')
    expect(out).toContain("translate3d(0%, 0, 0)")
  })

  test("one slide has no previous, next or dots", () => {
    const out = renderToStaticMarkup(
      <Carousel label="Places">
        <img alt="Coast" />
      </Carousel>,
    )
    expect(out).not.toContain("carousel-previous")
    expect(out).not.toContain("carousel-indicator")
  })
})

describe("Carousel interaction", () => {
  let container: HTMLDivElement
  let root: Root
  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  const region = () => container.querySelector<HTMLElement>('[data-slot="carousel"]')!
  const previous = () => container.querySelector<HTMLButtonElement>('[data-slot="carousel-previous"]')!
  const next = () => container.querySelector<HTMLButtonElement>('[data-slot="carousel-next"]')!
  const dots = () => [...container.querySelectorAll<HTMLButtonElement>('[data-slot="carousel-indicator"]')]
  const track = () => container.querySelector<HTMLElement>('[data-slot="carousel-track"]')!
  const items = () => [...container.querySelectorAll<HTMLElement>('[data-slot="carousel-item"]')]

  test("next, back and a dot move the track", () => {
    act(() => root.render(<Photos />))
    act(() => next().click())
    expect(track().style.transform).toBe("translate3d(-100%, 0, 0)")
    expect(dots()[1].getAttribute("aria-current")).toBe("true")
    expect(items()[0].hasAttribute("inert")).toBe(true)
    expect(items()[1].hasAttribute("inert")).toBe(false)
    act(() => previous().click())
    expect(track().style.transform).toBe("translate3d(0%, 0, 0)")
    act(() => dots()[2].click())
    expect(track().style.transform).toBe("translate3d(-200%, 0, 0)")
    expect(region().querySelector('[aria-live="polite"]')!.textContent).toBe("3 of 3")
  })

  test("loop off disables the button at each end", () => {
    act(() => root.render(<Photos loop={false} />))
    expect(previous().disabled).toBe(true)
    expect(next().disabled).toBe(false)
    act(() => dots()[2].click())
    expect(next().disabled).toBe(true)
    expect(previous().disabled).toBe(false)
  })

  test("arrow keys move the slide and Home and End jump", () => {
    act(() => root.render(<Photos />))
    const key = (key: string) => region().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }))
    act(() => key("ArrowRight"))
    expect(track().style.transform).toBe("translate3d(-100%, 0, 0)")
    act(() => key("ArrowLeft"))
    expect(track().style.transform).toBe("translate3d(0%, 0, 0)")
    act(() => key("End"))
    expect(track().style.transform).toBe("translate3d(-200%, 0, 0)")
    act(() => key("Home"))
    expect(track().style.transform).toBe("translate3d(0%, 0, 0)")
  })

  test("shared keyboard behaviors: arrows step the slide, Home and End jump, and a looping carousel wraps", async () => {
    await act(async () => root.render(<Photos />))
    await expectKeySteps(region(), () => track().style.transform, [
      { key: "ArrowRight", expected: "translate3d(-100%, 0, 0)" },
      { key: "End", expected: "translate3d(-200%, 0, 0)" },
      { key: "ArrowRight", expected: "translate3d(0%, 0, 0)" },
      { key: "ArrowLeft", expected: "translate3d(-200%, 0, 0)" },
      { key: "Home", expected: "translate3d(0%, 0, 0)" },
    ])
  })

  test("a controlled index stays where the parent puts it", () => {
    const seen: number[] = []
    act(() => root.render(<Photos index={1} onIndexChange={(index) => seen.push(index)} />))
    expect(track().style.transform).toBe("translate3d(-100%, 0, 0)")
    act(() => next().click())
    expect(seen).toEqual([2])
    expect(track().style.transform).toBe("translate3d(-100%, 0, 0)")
  })

  // jsdom may lack PointerEvent; a MouseEvent with a pointerId reads the same to React.
  function pointer(target: Element, type: string, x: number, y = 0) {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 })
    Object.defineProperty(event, "pointerId", { value: 1 })
    target.dispatchEvent(event)
  }
  const viewport = () => container.querySelector<HTMLElement>('[data-slot="carousel-viewport"]')!

  test("the slide follows a sideways drag and moves on release", () => {
    act(() => root.render(<Photos />))
    act(() => pointer(viewport(), "pointerdown", 200))
    act(() => pointer(viewport(), "pointermove", 140))
    // While dragging the track sits under the finger, with no transition.
    expect(track().style.transform).toBe("translate3d(calc(0% + -60px), 0, 0)")
    expect(viewport().hasAttribute("data-dragging")).toBe(true)
    expect(classesOf(carouselTrackClassName).has("in-data-dragging:transition-none")).toBe(true)
    act(() => pointer(viewport(), "pointerup", 140))
    expect(viewport().hasAttribute("data-dragging")).toBe(false)
    expect(track().style.transform).toBe("translate3d(-100%, 0, 0)")
    expect(dots()[1].getAttribute("aria-current")).toBe("true")
  })

  test("a short drag springs back, and the click that ends a drag does not reach the slide", () => {
    let clicks = 0
    act(() =>
      root.render(
        <Carousel label="Places">
          <button type="button" onClick={() => clicks++}>Open</button>
          <img alt="Ridge" />
        </Carousel>,
      ),
    )
    const slideButton = container.querySelector<HTMLButtonElement>('[data-slot="carousel-item"] button')!
    act(() => pointer(slideButton, "pointerdown", 200))
    act(() => pointer(slideButton, "pointermove", 188))
    act(() => pointer(slideButton, "pointerup", 188))
    act(() => slideButton.click())
    expect(clicks).toBe(0)
    expect(track().style.transform).toBe("translate3d(0%, 0, 0)")
    // A plain tap still reaches it.
    act(() => pointer(slideButton, "pointerdown", 200))
    act(() => pointer(slideButton, "pointerup", 200))
    act(() => slideButton.click())
    expect(clicks).toBe(1)
  })

  test("a mostly vertical move is left to the page", () => {
    act(() => root.render(<Photos />))
    act(() => pointer(viewport(), "pointerdown", 200, 100))
    act(() => pointer(viewport(), "pointermove", 180, 160))
    act(() => pointer(viewport(), "pointermove", 100, 200))
    expect(viewport().hasAttribute("data-dragging")).toBe(false)
    act(() => pointer(viewport(), "pointerup", 100, 200))
    expect(track().style.transform).toBe("translate3d(0%, 0, 0)")
  })

  test("past the first slide with loop off the track gives way slowly and springs back", () => {
    act(() => root.render(<Photos loop={false} />))
    act(() => pointer(viewport(), "pointerdown", 100))
    act(() => pointer(viewport(), "pointermove", 200))
    expect(track().style.transform).toBe("translate3d(calc(0% + 35px), 0, 0)")
    act(() => pointer(viewport(), "pointerup", 200))
    expect(track().style.transform).toBe("translate3d(0%, 0, 0)")
    expect(dots()[0].getAttribute("aria-current")).toBe("true")
  })

  test("showStepButtons off leaves swipe and the dots, for a phone", () => {
    act(() =>
      root.render(
        <Carousel label="Places" showStepButtons={false}>
          <img alt="Coast" />
          <img alt="Ridge" />
        </Carousel>,
      ),
    )
    expect(container.querySelector('[data-slot="carousel-previous"]')).toBeNull()
    expect(container.querySelector('[data-slot="carousel-next"]')).toBeNull()
    expect(dots()).toHaveLength(2)
    act(() => pointer(viewport(), "pointerdown", 200))
    act(() => pointer(viewport(), "pointermove", 100))
    act(() => pointer(viewport(), "pointerup", 100))
    expect(dots()[1].getAttribute("aria-current")).toBe("true")
  })

  test("each dot button is the 16px hit area around the mark", () => {
    act(() => root.render(<Photos />))
    for (const button of dots()) expect(button.className).toContain("size-4")
  })
})

describe("Carousel matches components/carousel.spec.json", () => {
  test("applies every bound token", () => {
    const step = classesOf(carouselStepClassName)
    const dot = classesOf(carouselDotClassName)
    const byPart: Record<string, Set<string>> = {
      viewport: classesOf(carouselViewportClassName),
      track: classesOf(carouselTrackClassName),
      step,
      hitArea: step,
      pill: classesOf(carouselPillClassName),
      dot,
      icon: dot,
    }
    const missing = bindingsFor(carouselSpec, {})
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.part} ${b.className}`)
    expect(missing).toEqual([])
    // Round glass keeps one edge color: the lighter top side would be a crescent with hard ends.
    expect(step.has("material-even-edge")).toBe(true)
    expect(classesOf(carouselPillClassName).has("material-even-edge")).toBe(true)
    expect(dot.has("size-4")).toBe(true)
    expect(dot.has("before:min-h-(--size-target-min)")).toBe(false)
    expect(dot.has("before:min-w-(--size-target-min)")).toBe(false)
  })

  test("every spec example renders", () => {
    for (const example of carouselSpec.examples) {
      const out = renderToStaticMarkup(
        <>
          {renderJsx(parseJsx(example.code), {
            components: scopeComponents,
            values: exampleHandlers,
          })}
        </>,
      )
      expect(out, example.title).toContain('data-slot="carousel"')
      expect(out, example.title).toContain("images.unsplash.com")
    }
  })
})
