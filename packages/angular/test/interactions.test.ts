import { afterEach, describe, expect, test, vi } from "vitest"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/registry/werewolf/angular/ui/accordion"
import { Avatar } from "@/registry/werewolf/angular/ui/avatar"
import { Button } from "@/registry/werewolf/angular/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/werewolf/angular/ui/collapsible"
import { CopyButton } from "@/registry/werewolf/angular/ui/copy-button"
import { Image } from "@/registry/werewolf/angular/ui/image"
import { List, ListItem } from "@/registry/werewolf/angular/ui/list"
import { Logo } from "@/registry/werewolf/angular/ui/logo"
import { Pagination } from "@/registry/werewolf/angular/ui/pagination"
import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/angular/ui/radio-group"
import { Rating } from "@/registry/werewolf/angular/ui/rating"
import { ScrollArea } from "@/registry/werewolf/angular/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/werewolf/angular/ui/tabs"
import { Timeline, TimelineItem } from "@/registry/werewolf/angular/ui/timeline"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/angular/ui/toggle-group"
import { Toggle } from "@/registry/werewolf/angular/ui/toggle"
import { Token } from "@/registry/werewolf/angular/ui/token"
import { Toolbar } from "@/registry/werewolf/angular/ui/toolbar"
import { compositeStep } from "@/registry/werewolf/angular/lib/composite-focus"
import { $, change, key, show, wait } from "./helpers/act"

const all = <T extends HTMLElement = HTMLElement>(host: ParentNode, selector: string) => [...host.querySelectorAll<T>(selector)]
const slot = (name: string) => `[data-slot="${name}"]`

afterEach(() => vi.useRealTimers())

test("RadioGroup: a press picks the option, and the arrow keys pick the next", () => {
  const { host, state, draw } = show([RadioGroup, RadioGroupItem], '<ww-radio-group [(value)]="value" aria-label="Plan"><ww-radio-group-item value="a" aria-label="A" /><ww-radio-group-item value="b" aria-label="B" /></ww-radio-group>', { value: undefined as string | undefined })
  const items = all<HTMLButtonElement>(host, '[role="radio"]')
  items[1].click()
  draw()
  expect(state.value).toBe("b")
  items[1].focus()
  key(items[1], "ArrowDown")
  draw()
  expect(document.activeElement).toBe(items[0])
  expect(state.value).toBe("a")
})

test("ToggleGroup: a press turns an item on, and one item holds the Tab stop", () => {
  const { host, state, draw } = show([ToggleGroup, ToggleGroupItem], '<div wwToggleGroup type="single" [(value)]="value" aria-label="Align"><button wwToggleGroupItem value="a">A</button><button wwToggleGroupItem value="b">B</button></div>', { value: undefined as string | undefined })
  const items = all<HTMLButtonElement>(host, slot("toggle-group-item"))
  expect(items.map((item) => item.tabIndex)).toEqual([0, -1])
  items[1].click()
  draw()
  expect(state.value).toBe("b")
  expect(items.map((item) => item.tabIndex)).toEqual([-1, 0])
})

test("Accordion: a press opens a section, and the arrow keys move between triggers", () => {
  const { host, state, draw } = show(
    [Accordion, AccordionContent, AccordionItem, AccordionTrigger],
    `<div wwAccordion [(value)]="value">
      <div wwAccordionItem value="a"><ww-accordion-trigger>Shipping</ww-accordion-trigger><ww-accordion-content>Two days.</ww-accordion-content></div>
      <div wwAccordionItem value="b"><ww-accordion-trigger>Returns</ww-accordion-trigger><ww-accordion-content>Thirty days.</ww-accordion-content></div>
    </div>`,
    { value: undefined as string | undefined },
  )
  const triggers = all(host, slot("accordion-trigger"))
  triggers[0].click()
  draw()
  expect(state.value).toBe("a")
  expect($(host, slot("accordion-item")).getAttribute("data-state")).toBe("open")
  triggers[0].focus()
  key(triggers[0], "ArrowDown")
  expect(document.activeElement).toBe(triggers[1])
  key(triggers[1], "ArrowDown")
  expect(document.activeElement).toBe(triggers[0])
})

test("Collapsible: a press opens it", () => {
  const { host, state, draw } = show([Collapsible, CollapsibleContent, CollapsibleTrigger], '<div wwCollapsible [(open)]="open"><button wwCollapsibleTrigger>Details</button><ww-collapsible-content>More text.</ww-collapsible-content></div>', { open: false })
  expect($(host, slot("collapsible-content"))).toBeNull()
  $(host, slot("collapsible-trigger")).click()
  draw()
  expect(state.open).toBe(true)
  expect($(host, slot("collapsible-body")).textContent).toBe("More text.")
})

test("Avatar keeps the photo out until it loads, with the initials showing", () => {
  const { host } = show([Avatar], '<ww-avatar alt="Ada" src="/ada.png" class="ring-2">AL</ww-avatar>')
  const root = $(host, slot("avatar"))
  expect(root.className).toContain("ring-2")
  expect($(root, slot("avatar-image"))).toBeNull()
  expect($(root, slot("avatar-fallback")).textContent!.trim()).toBe("AL")
})

test("ScrollArea (scroll-area.chaining): contains overscroll on the viewport by default", () => {
  const { host, draw } = show([ScrollArea], '<ww-scroll-area label="Log">Rows</ww-scroll-area>')
  draw()
  expect($(host, slot("scroll-area-viewport")).classList.contains("overscroll-contain")).toBe(true)
})

test("ScrollArea takes focus itself only while it holds no control", () => {
  const stop = (content: string) => {
    const { host, draw } = show([ScrollArea], `<ww-scroll-area label="Log">${content}</ww-scroll-area>`)
    draw()
    return $(host, slot("scroll-area-viewport")).getAttribute("tabindex")
  }
  expect(stop("Rows")).toBe("0")
  expect(stop("<button>Retry</button>")).toBeNull()
})

test("Tabs: a press selects the tab; the arrow keys move and select, past a disabled one", () => {
  const { host, state, draw } = show(
    [Tabs, TabsContent, TabsList, TabsTrigger],
    `<div wwTabs [(value)]="value"><div wwTabsList aria-label="Sections">
      <button wwTabsTrigger value="a">Account</button><button wwTabsTrigger value="b" disabled>Billing</button><button wwTabsTrigger value="c">Settings</button>
    </div><ww-tabs-content value="a">One</ww-tabs-content><ww-tabs-content value="c">Three</ww-tabs-content></div>`,
    { value: "a" as string | undefined },
  )
  const tabs = all(host, '[role="tab"]')
  tabs[2].dispatchEvent(new MouseEvent("mousedown", { button: 0, bubbles: true }))
  draw()
  expect(state.value).toBe("c")
  expect(tabs[2].getAttribute("aria-selected")).toBe("true")
  tabs[2].focus()
  key(tabs[2], "ArrowRight")
  draw()
  expect(document.activeElement).toBe(tabs[0])
  expect(state.value).toBe("a")
})

describe("Rating", () => {
  test("a partial star fills with a gradient up to its share", () => {
    const { host } = show([Rating], '<ww-rating readonly [value]="3.5" dir="ltr" />')
    const gradient = $(host, "linearGradient")
    expect(gradient.namespaceURI).toBe("http://www.w3.org/2000/svg")
    expect($(gradient, "stop").getAttribute("offset")).toBe("50%")
    expect($(host, "svg:has(linearGradient)").style.fill).toContain(`#${gradient.id}`)
  })

  test("picking a star and End give the value", () => {
    const { host, state, draw } = show([Rating], '<ww-rating aria-label="Rate it" [(value)]="value" />', { value: 1 })
    const options = all(host, slot("rating-option"))
    options[3].click()
    draw()
    expect(state.value).toBe(4)
    key(options[3], "End")
    draw()
    expect(state.value).toBe(5)
    expect(all(host, slot("rating-item")).map((item) => item.getAttribute("data-state"))).toEqual(Array(5).fill("checked"))
    expect(options[4].getAttribute("tabindex")).toBe("0")
  })

  test("a max outside 1 to 10 throws, like React", () => {
    expect(() => show([Rating], '<ww-rating [max]="11" aria-label="x" />')).toThrow(RangeError)
  })
})

test("Pagination: a press on a page sets it, and Previous goes back from there", () => {
  const { host, state, draw } = show([Pagination], '<nav wwPagination [(page)]="page" [pageCount]="5"></nav>', { page: 2 })
  $(host, '[aria-label="Page 4"]').click()
  draw()
  expect(state.page).toBe(4)
  $(host, slot("pagination-link")).click()
  draw()
  expect(state.page).toBe(3)
  expect($(host, '[aria-current="page"]').textContent!.trim()).toBe("3")
})

test("CopyButton copies, says so, and goes back", async () => {
  vi.useFakeTimers()
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
  const copies: string[] = []
  const { host, draw } = show([CopyButton], '<button wwCopyButton value="abc" timeout="500" (copied)="copied($event)"></button>', { copied: (value: string) => copies.push(value) })
  const button = $(host, "button")
  button.click()
  await vi.advanceTimersByTimeAsync(0)
  draw()
  expect(writeText).toHaveBeenCalledWith("abc")
  expect(copies).toEqual(["abc"])
  expect(button.getAttribute("aria-label")).toBe("Copied")
  expect($(host, '[role="status"]').textContent).toBe("Copied")
  await vi.advanceTimersByTimeAsync(500)
  draw()
  expect(button.getAttribute("aria-label")).toBe("Copy")
})

test("Token: the remove button tells the app", () => {
  let removed = 0
  const { host } = show([Token], '<span wwToken removeLabel="Remove a" (remove)="remove()">a</span>', { remove: () => removed++ })
  $(host, slot("token-remove")).click()
  expect(removed).toBe(1)
})

test("Image fades in once loaded", () => {
  let loads = 0
  const { host, draw } = show([Image], '<ww-image src="/photo.jpg" alt="" (loaded)="loaded()" />', { loaded: () => loads++ })
  expect($(host, slot("image")).getAttribute("data-status")).toBe("loading")
  $(host, slot("image-full")).dispatchEvent(new Event("load"))
  draw()
  expect($(host, slot("image")).getAttribute("data-status")).toBe("loaded")
  expect($(host, slot("image-full")).getAttribute("data-loaded")).toBe("")
  expect(loads).toBe(1)
})

describe("List", () => {
  test("the row and its checkbox toggle selection once", () => {
    const { host, state, draw } = show([List, ListItem], '<ul wwList label="Pick" selectionMode><ww-list-item title="One" [(selected)]="on" /></ul>', { on: false })
    $(host, slot("list-item")).click()
    draw()
    expect(state.on).toBe(true)
    $(host, slot("checkbox")).click()
    draw()
    expect(state.on).toBe(false)
    expect($(host, slot("checkbox")).getAttribute("aria-labelledby")).toBe($(host, slot("list-title")).id)
  })

  test("a swipe opens the trailing actions and a press closes the row", () => {
    const remove = vi.fn()
    const press = vi.fn()
    const { host, draw } = show([List, ListItem], '<ul wwList label="Mail"><ww-list-item (press)="press()" title="Hello" [trailingActions]="actions" /></ul>', { press, actions: [{ label: "Delete", onPress: remove }] })
    const foreground = $(host, slot("list-swipe-foreground"))
    const pointer = (type: string, clientX: number) => {
      foreground.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, clientX, clientY: 0, button: 0 }), { pointerId: 1, isPrimary: true }))
      draw()
    }
    pointer("pointerdown", 200)
    pointer("pointermove", 100)
    pointer("pointerup", 100)
    expect(foreground.getAttribute("style")).toContain("translate3d(-76px")
    // The click that ends the drag, then a press on the open row, close it without pressing it.
    $(host, slot("list-item")).click()
    $(host, slot("list-item")).click()
    draw()
    expect(press).not.toHaveBeenCalled()
    expect(foreground.getAttribute("style") ?? "").not.toContain("translate3d")
    $(host, slot("list-item")).click()
    expect(press).toHaveBeenCalledOnce()
    $(host, slot("list-swipe-action")).click()
    expect(remove).toHaveBeenCalledOnce()
  })

  test("only the first and last row follow the box's corners", () => {
    const { host, draw } = show([List, ListItem], '<ul wwList label="x"><ww-list-item title="a" /><ww-list-item title="b" /><ww-list-item title="c" /></ul>')
    draw()
    const corners = all(host, slot("list-row")).map((row) => ["rounded-t-", "rounded-b-"].map((name) => row.className.includes(name)))
    expect(corners).toEqual([[true, false], [false, false], [false, true]])
  })

  test("draws no line above the first row after a row is added in front or moved", async () => {
    const { host, fixture, draw } = show([List, ListItem], '<ul wwList label="x">@for (item of items; track item) {<ww-list-item [title]="item" />}</ul>', { items: ["a", "b"] })
    const lines = async () => {
      await wait(20)
      draw()
      return all(host, slot("list-row")).map((row) => all(row, slot("separator")).length)
    }
    expect(await lines()).toEqual([0, 1])
    for (const items of [["new", "a", "b"], ["b", "new", "a"]]) {
      change(fixture, { items })
      expect(await lines()).toEqual([0, 1, 1])
    }
  })
})

test("Timeline draws no connector after its last item, also once items are added or change places", async () => {
  const { host, fixture, draw } = show([Timeline, TimelineItem], '<ww-timeline>@for (item of items; track item) {<ww-timeline-item [title]="item" />}</ww-timeline>', { items: ["a", "b", "c"] })
  const connectors = async () => {
    await wait(20)
    draw()
    return all(host, slot("timeline-item")).map((item) => [item.hasAttribute("data-last"), all(item, slot("timeline-connector")).length])
  }
  const [line, end] = [[false, 1], [true, 0]]
  expect(await connectors()).toEqual([line, line, end])
  change(fixture, { items: ["c", "a", "b"] })
  expect(await connectors()).toEqual([line, line, end])
  change(fixture, { items: ["c", "a", "b", "d"] })
  expect(await connectors()).toEqual([line, line, line, end])
})

describe("Toolbar", () => {
  test("one Tab stop, and the arrow keys move through every control", () => {
    const { host, draw } = show(
      [Button, ToggleGroup, ToggleGroupItem, Toolbar],
      '<div wwToolbar aria-label="Formatting"><div wwToggleGroup type="multiple" aria-label="Text style"><button wwToggleGroupItem value="bold">B</button><button wwToggleGroupItem value="italic">I</button></div><button wwButton>Share</button></div>',
    )
    draw()
    const buttons = all(host, "button")
    const stops = () => buttons.map((button) => button.getAttribute("tabindex"))
    expect(stops()).toEqual(["0", "-1", "-1"])
    buttons[0].focus()
    key(buttons[0], "ArrowRight")
    key(buttons[1], "ArrowRight")
    expect(document.activeElement).toBe(buttons[2])
    draw()
    expect(stops()).toEqual(["-1", "-1", "0"])
    key(buttons[2], "Home")
    expect(document.activeElement).toBe(buttons[0])
  })

  test("the step rule follows the writing direction and wraps", () => {
    const options = { orientation: "horizontal" as const, loop: true, dir: "rtl" as const }
    expect(compositeStep(0, 3, "ArrowLeft", options)).toBe(1)
    expect(compositeStep(0, 3, "ArrowRight", options)).toBe(2)
    expect(compositeStep(2, 3, "ArrowLeft", { ...options, loop: false })).toBe(2)
    expect(compositeStep(1, 3, "ArrowDown", options)).toBeNull()
  })
})

describe("Logo", () => {
  test("the brand color, the full-color mark and the flag are drawn like React", () => {
    const drawn = (attrs: string) => show([Logo], `<ww-logo ${attrs} />`).host.innerHTML
    expect(drawn('name="claude"')).toMatch(/style="[^"]*color: (?:#D97757|rgb\(217, 119, 87\));?"/i)
    expect(drawn('name="google"')).toContain("<path")
    expect(drawn('country="vn"')).toContain('viewBox="0 0 640 480"')
  })

  test("two copies of a full-color mark never share an id", () => {
    const ids = all(show([Logo], '<ww-logo name="instagram" /><ww-logo name="instagram" />').host, "[id]").map((node) => node.id)
    expect(ids.length).toBeGreaterThan(1)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

const radios = (group: string, first = "") => [[RadioGroup, RadioGroupItem], `<ww-radio-group aria-label="Plan" ${group}><ww-radio-group-item value="a" aria-label="A" ${first} /><ww-radio-group-item value="b" aria-label="B" /><ww-radio-group-item value="c" aria-label="C" /></ww-radio-group>`] as const
const toggles = (group: string, first = "") => [[ToggleGroup, ToggleGroupItem], `<div wwToggleGroup type="single" aria-label="Align" ${group}><button wwToggleGroupItem value="a" ${first}>A</button><button wwToggleGroupItem value="b">B</button><button wwToggleGroupItem value="c">C</button></div>`] as const
const tabs = (group: string, first = "") => [[Tabs, TabsList, TabsTrigger], `<div wwTabs ${group}><div wwTabsList aria-label="Sections"><button wwTabsTrigger value="a" ${first}>A</button><button wwTabsTrigger value="b">B</button><button wwTabsTrigger value="c">C</button></div></div>`] as const
const ITEMS = '[data-slot="radio-group-item"], [data-slot="toggle-group-item"], [role="tab"]'
/** The items the Tab key stops at. */
const stops = (host: HTMLElement) => all<HTMLButtonElement>(host, ITEMS).filter((item) => item.tabIndex === 0 && !item.disabled).map((item) => item.textContent!.trim() || item.ariaLabel)

describe("one item takes the Tab key", () => {
  for (const [name, source] of [["RadioGroup", radios], ["ToggleGroup", toggles], ["Tabs", tabs]] as const)
    test.each([
      ["nothing is picked", source(""), "A"],
      ["the value is empty", source('value=""'), "A"],
      ["the value names no item", source('value="gone"'), "A"],
      ["an item is picked", source('value="c"'), "C"],
      ["the first item is disabled", source("", "disabled"), "B"],
      ["the picked item is disabled", source('value="a"', "disabled"), "B"],
    ])(`${name}: %s`, (_, [imports, template], stop) => {
      const { host, draw } = show(imports, template)
      draw()
      expect(stops(host)).toEqual([stop])
    })

  test("RadioGroup hands it to the option that gets picked", () => {
    const { host, draw } = show(...radios(""))
    all(host, ITEMS)[1].click()
    draw()
    expect(stops(host)).toEqual(["B"])
  })
})

test("the app's own handler runs first, and preventDefault in it leaves the part as it is", () => {
  const { host, state, draw } = show(
    [Collapsible, CollapsibleTrigger, Toggle, ToggleGroup, ToggleGroupItem],
    `<button wwToggle [(pressed)]="pressed" (click)="stop($event)">x</button>
    <div wwToggleGroup type="single" [(value)]="value"><button wwToggleGroupItem value="a" (click)="stop($event)">a</button></div>
    <div wwCollapsible [(open)]="open"><button wwCollapsibleTrigger (click)="stop($event)">more</button></div>`,
    { pressed: false, value: undefined as string | undefined, open: false, stop: (event: Event) => event.preventDefault() },
  )
  for (const button of all(host, "button")) button.click()
  draw()
  expect([state.pressed, state.value, state.open]).toEqual([false, undefined, false])
  state.stop = () => {}
  for (const button of all(host, "button")) button.click()
  expect([state.pressed, state.value, state.open]).toEqual([true, "a", true])
})
