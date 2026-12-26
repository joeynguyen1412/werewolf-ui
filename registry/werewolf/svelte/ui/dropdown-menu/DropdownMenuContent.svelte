<script lang="ts">
  import { getContext } from "svelte"
  import { DropdownMenu as MenuPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { DROPDOWN_MENU_COLLISION_PADDING, DROPDOWN_MENU_SIDE_OFFSET, dropdownMenuContentClassName, dropdownMenuModalKey, type DropdownMenuContentProps } from "."

  // Attributes (an aria-label, a data-slot of a menu built on this one) go on the menu, not on the portal around it.
  let {
    side = "bottom",
    align = "start",
    sideOffset = DROPDOWN_MENU_SIDE_OFFSET,
    alignOffset = 0,
    collisionPadding = DROPDOWN_MENU_COLLISION_PADDING,
    avoidCollisions = true,
    loop = false,
    forceMount,
    class: className,
    children,
    ...rest
  }: DropdownMenuContentProps = $props()
  const modal = getContext<((close?: boolean) => boolean) | undefined>(dropdownMenuModalKey) ?? (() => true)

  // A Dialog, Sheet or AlertDialog under a modal menu still takes a finger. So there the menu takes a finger's press
  // before anything else hears it, and closes at its click, or at the contextmenu of a long press. Neither goes further.
  // A swipe brings neither and leaves the menu open. The listeners go a moment after the finger lifts.
  function guardTouch(menu: HTMLElement) {
    if (!modal()) return
    const types = ["click", "contextmenu", "pointerup", "pointercancel"]
    // The app keeps the menu open, or it is closed already.
    let kept = false
    const end = () => types.map((each) => removeEventListener(each, after, true))
    function after(event: Event) {
      const type = event.type
      // "click" and "contextmenu"
      if (type[0] === "c") {
        event.preventDefault()
        event.stopPropagation()
        // Closes once: the root's answer is true here, so a long press's click does not close it again.
        kept ||= modal(true)
      }
      // After a long press the click is still to come, if there is one. By a moment after the finger lifts it has.
      if (type === "pointerup") setTimeout(end, 400)
      else if (type !== "contextmenu") end()
    }
    function take(event: PointerEvent) {
      const target = event.target as Element
      // The layer pressed in, or else the first one. A Dialog that opened after the menu, so comes after it in the
      // document, keeps its presses.
      const layer = target.closest("[role$=dialog]") ?? document.querySelector("[role$=dialog]")
      if (!layer || layer.compareDocumentPosition(menu) & 2 || event.pointerType !== "touch" || menu.dataset.state !== "open" || target.closest("[role=menu]")) return
      event.stopPropagation()
      rest.onInteractOutside?.(event)
      kept = event.defaultPrevented
      event.preventDefault()
      types.map((each) => addEventListener(each, after, true))
    }
    addEventListener("pointerdown", take, true)
    return () => removeEventListener("pointerdown", take, true)
  }
</script>

<MenuPrimitive.Portal>
  <MenuPrimitive.Content
    data-slot="dropdown-menu-content"
    preventScroll={modal()}
    strategy="fixed"
    {...rest}
    {@attach guardTouch}
    {side}
    {align}
    {sideOffset}
    {alignOffset}
    {collisionPadding}
    {avoidCollisions}
    {loop}
    forceMount={forceMount || undefined}
    class={cn(dropdownMenuContentClassName, className)}
  >
    {@render children?.()}
  </MenuPrimitive.Content>
</MenuPrimitive.Portal>
