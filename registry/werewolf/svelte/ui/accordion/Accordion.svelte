<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { accordionControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { accordionClassName, accordionKey, type AccordionContext, type AccordionProps } from "."

  let {
    type = "single",
    value = $bindable(),
    defaultValue,
    onValueChange,
    collapsible = true,
    disabled = false,
    headingLevel = 3,
    dir,
    orientation = "vertical",
    class: className,
    children,
    onkeydown,
    ...rest
  }: AccordionProps = $props()

  // Uncontrolled, the accordion starts from defaultValue and keeps its own open sections.
  // svelte-ignore state_referenced_locally
  let own = $state<string | string[] | undefined>(defaultValue)
  const open = $derived<string[]>([value ?? own ?? []].flat())

  function toggle(section: string) {
    let next: string | string[]
    if (type === "multiple") next = open.includes(section) ? open.filter((v) => v !== section) : [...open, section]
    else if (open.includes(section)) {
      // A single accordion that is not collapsible keeps its open section on a second press.
      if (!collapsible) return
      next = ""
    } else next = section
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    own = undefined
    value = next
    onValueChange?.(next)
  }

  let root = $state<HTMLDivElement | null>(null)
  useAgentControl(() => accordionControl(() => root, { type }))

  setContext<AccordionContext>(accordionKey, {
    get headingLevel() {
      return headingLevel
    },
    get orientation() {
      return orientation
    },
    get disabled() {
      return disabled
    },
    isOpen: (section) => open.includes(section),
    toggle,
  })

  // The arrow keys move between the triggers of this accordion, Home and End go to the first and the last; disabled
  // triggers are skipped, and the ends wrap round.
  function keydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onkeydown?.(event)
    const target = event.target as HTMLElement
    if (event.defaultPrevented || target.dataset.slot !== "accordion-trigger") return
    const root = event.currentTarget
    const triggers = [...root.querySelectorAll<HTMLButtonElement>('[data-slot="accordion-trigger"]')].filter(
      (trigger) => !trigger.disabled && trigger.closest('[data-slot="accordion"]') === root,
    )
    const index = triggers.indexOf(target as HTMLButtonElement)
    if (index < 0) return
    const rtl = (dir ?? getComputedStyle(root).direction) === "rtl"
    const back = orientation === "vertical" ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft"
    const forward = orientation === "vertical" ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight"
    const next =
      event.key === forward ? (index + 1) % triggers.length
      : event.key === back ? (index - 1 + triggers.length) % triggers.length
      : event.key === "Home" ? 0
      : event.key === "End" ? triggers.length - 1
      : -1
    if (next < 0) return
    event.preventDefault()
    triggers[next].focus()
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions: the keys move focus between the triggers inside, which are buttons. -->
<div data-slot="accordion" {...rest} bind:this={root} data-orientation={orientation} {...dir ? { dir } : {}} class={cn(accordionClassName, className)} onkeydown={keydown}>
  {@render children?.()}
</div>
